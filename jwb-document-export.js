(() => {
    'use strict';

    const pageStyle = `
        @page { size: A4; margin: 15mm 14mm; }
        body { color: #1e293b; overflow-wrap: anywhere; }
        h1, h2, h3, h4, .grammar-point, .jwb-question-instructions { break-after: avoid; page-break-after: avoid; }
        p, li, .jwb-cloze-passage { orphans: 2; widows: 2; }
        .triple-line, .jwb-exercise-grid, tr { break-inside: avoid; page-break-inside: avoid; }
        .triple-line > div { margin: 0; }
        .triple-line .head-zh { mso-keep-with-next: yes; }
        .triple-line .py { mso-keep-with-next: yes; }
        thead { display: table-header-group; }
        img { max-width: 100%; height: auto; }
        .jwb-word-bank { margin: 0 0 12pt; padding: 8pt 10pt; border: 1px solid #cbd5e1;
            background: #f8fafc; font: 700 11pt/1.65 Arial, 'Microsoft JhengHei', sans-serif; }
        .jwb-word-option, .jwb-cloze-blank { display: inline-block; white-space: nowrap; }
        .jwb-word-option { margin-right: 0.9em; }
        .jwb-question-instructions { font: 11pt/1.5 'Microsoft JhengHei', sans-serif; }
        .jwb-cloze-passage { font: 13pt/1.85 'Microsoft JhengHei', 'Microsoft YaHei', sans-serif; }
        .jwb-cloze-passage :is(div, p) { font-size: inherit !important; line-height: inherit !important; }
        .jwb-cloze-reference { margin-top: 14pt; padding-top: 6pt; border-top: 1px solid #cbd5e1; }
        .jwb-cloze-reference :is(div, p) { font-size: 10.5pt !important; line-height: 1.5 !important; margin: 0 0 2pt; }
        .jwb-pdf-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem;
            font: 14px/1.5 system-ui, sans-serif; padding: 0.65rem; margin-bottom: 1rem; background: #eff6ff; }
        .jwb-pdf-controls button { cursor: pointer; padding: 0.35rem 0.7rem; }
        @media print {
            html, body { margin: 0; padding: 0; }
            .jwb-pdf-controls { display: none !important; }
            th, .jwb-word-bank { print-color-adjust: exact; }
        }
    `;

    function safeDocument(html) {
        const page = new DOMParser().parseFromString(html, 'text/html');
        page.querySelectorAll('script,iframe,frame,object,embed,base,link,form,input,button,meta[http-equiv]').forEach(node => node.remove());
        for (const node of page.querySelectorAll('*')) {
            for (const attr of Array.from(node.attributes)) {
                if (/^on/i.test(attr.name) || /^\s*(?:javascript|vbscript):/i.test(attr.value)) node.removeAttribute(attr.name);
            }
        }
        return page;
    }

    function renderNotes(markdown, renderMarkdown) {
        const lines = String(markdown).replace(/\r\n?/g, '\n').split('\n');
        const output = document.createElement('div');
        const pending = [];
        const sectionHeading = /^\s*(?:#{1,6}\s+)?(?:\*\*)?((?:[一二三四][、．.]\s*)[^*]+?)(?:\*\*)?\s*$/;
        const headings = /^(?:一[、．.]\s*核心|二[、．.]\s*重[点點]|三[、．.]\s*典型|四[、．.]\s*[课課]後?后?)/;
        const exampleLine = /^\s*(?:[-*+]\s+|\d+[.、)）]+\s*)?(?:\*\*)?(中文|[汉漢]字|拼音|译文|譯文|翻[译譯]|英文|英[语語]|Pinyin|English|Translation)\s*(?:\*\*)?[:：]\s*(?:\*\*)?\s*(.+)$/i;
        const pinyinTones = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹḿ]/i;
        const looksLikePinyin = value => pinyinTones.test(value) && /^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüńňǹḿ\p{M}\d\p{P}\p{Z}\s]+$/iu.test(value);
        const textOf = html => safeDocument(html).body.textContent.trim();
        function flush() {
            if (!pending.length) return;
            const page = safeDocument(renderMarkdown(pending.splice(0).join('\n')));
            output.append(...page.body.childNodes);
        }
        function addExample(values) {
            flush();
            const block = document.createElement('div');
            block.className = 'triple-line';
            ['head-zh', 'py', 'en'].forEach((className, index) => {
                const row = document.createElement('div');
                row.className = className;
                if (index < 2) row.setAttribute('style', 'page-break-after:avoid;mso-keep-with-next:yes');
                const contents = safeDocument(renderMarkdown(values[index])).body;
                if (contents.children.length === 1 && contents.firstElementChild.tagName === 'P') {
                    row.append(...contents.firstElementChild.childNodes);
                } else {
                    row.textContent = contents.textContent.trim();
                }
                block.append(row);
            });
            output.append(block);
        }

        let allowExamples = false;
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const heading = line.match(sectionHeading)?.[1].trim();
            if (heading && headings.test(heading)) {
                flush();
                const title = document.createElement('h2');
                title.textContent = heading;
                output.append(title);
                allowExamples = /^[二三]/.test(heading);
                continue;
            }
            const first = line.match(exampleLine);
            if (first && /^(?:中文|[汉漢]字)$/.test(first[1])) {
                let j = i + 1;
                while (j < lines.length && !lines[j].trim()) j++;
                const second = lines[j]?.match(exampleLine);
                let k = j + 1;
                while (k < lines.length && !lines[k].trim()) k++;
                const third = lines[k]?.match(exampleLine);
                if (second && /^(?:拼音|Pinyin)$/i.test(second[1]) && third && !/^(?:中文|[汉漢]字|拼音|Pinyin)$/i.test(third[1])) {
                    addExample([first[2], second[2], third[2]]);
                    i = k;
                    continue;
                }
            }
            if (allowExamples && /\p{Script=Han}/u.test(line) && looksLikePinyin(lines[i + 1]?.trim() || '')) {
                const translation = lines[i + 2]?.trim();
                if (translation && !translation.match(sectionHeading) && !/^(?:#{1,6}|\||【)/.test(translation)) {
                    addExample([line.replace(/^\s*\d+[.、)）]+\s*/, ''), lines[i + 1].trim(), translation]);
                    i += 2;
                    continue;
                }
            }
            pending.push(line);
        }
        flush();
        return output.innerHTML;
    }

    function formatCloze(clone, traditional) {
        if (!clone.classList.contains('quiz-board')) return;
        const bank = Array.from(clone.children).find(el => /【備選詞庫】|【备选词库】/.test(el.firstElementChild?.textContent || ''));
        const passage = bank?.nextElementSibling;
        if (!passage || passage.matches('.wp-no-export, .wp-export-bar')) return;
        bank.className = 'jwb-word-bank';
        bank.removeAttribute('style');
        passage.classList.add('jwb-cloze-passage');
        passage.removeAttribute('style');
        const bankTitle = bank.firstElementChild;
        const options = bank.textContent.slice(bankTitle.textContent.length).trim();
        const tokens = options.split(/\s+(?=[A-Z]+[.．]\s*)/u);
        bank.replaceChildren(bankTitle, document.createTextNode(' '));
        for (const token of tokens.filter(Boolean)) {
            const option = document.createElement('span');
            option.className = 'jwb-word-option';
            option.style.whiteSpace = 'nowrap';
            option.textContent = token;
            bank.append(option, ' ');
        }
        const instructions = document.createElement('p');
        instructions.className = 'jwb-question-instructions';
        instructions.textContent = traditional ? '請從詞庫選出最合適的詞語填入各空格。' : '请从词库选出最合适的词语填入各空格。';
        bank.before(instructions);

        const glossaryLine = /^[\p{Script=Han}]{1,12}\s*[:：]\s*[a-z][^。！？]*$/iu;
        const glossary = [];
        let glossaryCount = 0;
        const isNumberedBlank = el => el.matches('span') && /^\(\d+\)$/.test(el.textContent.trim()) && el.style.borderBottom.includes('solid');
        for (const node of passage.childNodes) {
            if (node.nodeType === Node.ELEMENT_NODE && (isNumberedBlank(node) || Array.from(node.querySelectorAll('span')).some(isNumberedBlank))) break;
            const text = node.textContent.trim();
            if (!text) {
                if (node.nodeType !== Node.ELEMENT_NODE || (!node.matches('img,svg,table,canvas') && !node.querySelector('img,svg,table,canvas'))) glossary.push(node);
                else break;
                continue;
            }
            const cloneText = node.cloneNode(true);
            if (cloneText.nodeType === Node.ELEMENT_NODE) {
                cloneText.querySelectorAll('br').forEach(el => el.replaceWith('\n'));
                cloneText.querySelectorAll('div,p,li').forEach(el => el.after('\n'));
            }
            const lines = cloneText.textContent.split('\n').map(line => line.trim()).filter(Boolean);
            if (!lines.every(line => glossaryLine.test(line))) break;
            glossary.push(node);
            glossaryCount += lines.length;
        }
        if (glossaryCount < 2) return;
        const reference = document.createElement('div');
        reference.className = 'jwb-cloze-reference';
        const title = document.createElement('h3');
        title.textContent = traditional ? '詞彙參考' : '词汇参考';
        reference.append(title, ...glossary);
        passage.after(reference);
    }

    function buildDocument(html, name, style = '', traditional = false) {
        const page = safeDocument(html);
        page.title = name;
        page.documentElement.lang = traditional ? 'zh-Hant' : 'zh-Hans';
        const sheet = page.createElement('style');
        sheet.textContent = style + pageStyle;
        page.head.append(sheet);
        return '<!doctype html>\n' + page.documentElement.outerHTML;
    }

    function openPdf(html) {
        const preview = window.open('', '_blank', 'width=940,height=780');
        if (!preview) throw new Error('请允许白板弹出打印预览，再试一次。');
        preview.opener = null;
        const page = safeDocument(html);
        const policy = page.createElement('meta');
        policy.httpEquiv = 'Content-Security-Policy';
        policy.content = "script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
        page.head.prepend(policy);
        preview.document.open();
        preview.document.write('<!doctype html>\n' + page.documentElement.outerHTML);
        preview.document.close();

        const controls = preview.document.createElement('div');
        controls.className = 'jwb-pdf-controls';
        const printButton = preview.document.createElement('button');
        printButton.type = 'button';
        printButton.textContent = '打印 / 另存为 PDF';
        printButton.addEventListener('click', () => preview.print());
        controls.append(printButton, '请在打印窗口选择「另存为 PDF」。可关闭页眉和页脚，只保留文档内容。');
        preview.document.body.prepend(controls);
        Promise.race([
            Promise.all([preview.document.fonts?.ready, ...Array.from(preview.document.images, img => img.decode().catch(() => {}))]),
            new Promise(resolve => setTimeout(resolve, 2000)),
        ]).then(() => {
            if (!preview.closed) {
                preview.focus();
                preview.print();
            }
        });
    }

    function download(html, name, format) {
        if (format === 'pdf') {
            openPdf(html);
            return true;
        }
        if (format !== 'docx' || typeof window.htmlDocx?.asBlob !== 'function') {
            throw new Error('DOCX 组件未加载，请刷新页面后重试。');
        }
        const link = document.createElement('a');
        const url = URL.createObjectURL(window.htmlDocx.asBlob(html));
        link.href = url;
        link.download = `${name}.docx`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return true;
    }

    window.JwbDocumentExport = { renderNotes, formatCloze, buildDocument, download };
})();

