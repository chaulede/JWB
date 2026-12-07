[Setup]
AppId=io.github.chaulede.jwb
AppName=JWB
AppVersion={#JwbVersion}
AppPublisher=chaulede
DefaultDirName={localappdata}\Programs\JWB
DefaultGroupName=JWB
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputBaseFilename=JWB-Windows-x64-Setup
UninstallDisplayIcon={app}\JWB.exe
CloseApplications=yes
RestartApplications=no
WizardStyle=modern
SolidCompression=yes

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "zhcn"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

[Files]
Source: "{#JwbSource}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\JWB"; Filename: "{app}\JWB.exe"

[Run]
Filename: "{app}\JWB.exe"; Description: "{cm:LaunchProgram,JWB}"; Flags: nowait postinstall skipifsilent
