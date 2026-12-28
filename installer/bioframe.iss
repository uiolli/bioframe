; Setup di BioFrame per Windows, compilato da build.mjs (ISCC /DVersion=x.y.z bioframe.iss).
; Installa il servizio BioFrame, che parte con Windows; il programma si usa dal browser.
; I dati stanno in C:\ProgramData\BioFrame: aggiornamento e disinstallazione non li toccano.

#ifndef Version
  #define Version "0.0.0"
#endif
#define Address "http://localhost:48731"

[Setup]
AppId={{B7D0B1C5-6E0A-4B57-9C2E-51F3A8D94E60}
AppName=BioFrame
AppVersion={#Version}
AppVerName=BioFrame {#Version}
AppPublisher=DevTub
VersionInfoVersion={#Version}
DefaultDirName={autopf}\BioFrame
DefaultGroupName=BioFrame
DisableProgramGroupPage=yes
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir=output
OutputBaseFilename=BioFrame-Setup-{#Version}
SetupIconFile=bioframe.ico
UninstallDisplayIcon={app}\bioframe.ico
UninstallDisplayName=BioFrame
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
SetupLogging=yes
CloseApplications=no

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[InstallDelete]
; Un aggiornamento non deve lasciare file della versione precedente
Type: filesandordirs; Name: "{app}\app"
Type: filesandordirs; Name: "{app}\runtime"

[Files]
Source: "staging\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[INI]
Filename: "{app}\BioFrame.url"; Section: "InternetShortcut"; Key: "URL"; String: "{#Address}"
Filename: "{app}\Guida.url"; Section: "InternetShortcut"; Key: "URL"; String: "{#Address}/guida.html"

[Icons]
Name: "{autodesktop}\BioFrame"; Filename: "{app}\BioFrame.url"; IconFilename: "{app}\bioframe.ico"
Name: "{group}\BioFrame"; Filename: "{app}\BioFrame.url"; IconFilename: "{app}\bioframe.ico"
Name: "{group}\Guida di BioFrame"; Filename: "{app}\Guida.url"; IconFilename: "{app}\bioframe.ico"
Name: "{group}\Attiva accesso remoto"; Filename: "{app}\runtime\accesso-remoto.cmd"; Parameters: "--attiva"; IconFilename: "{app}\bioframe.ico"
Name: "{group}\Disattiva accesso remoto"; Filename: "{app}\runtime\accesso-remoto.cmd"; Parameters: "--disattiva"; IconFilename: "{app}\bioframe.ico"

[Run]
Filename: "{#Address}"; Description: "Apri BioFrame"; Flags: postinstall shellexec nowait skipifsilent; Check: Ready

[UninstallDelete]
Type: files; Name: "{app}\BioFrame.url"
Type: files; Name: "{app}\Guida.url"
Type: filesandordirs; Name: "{app}\servizio"

[Code]
const
  Service = 'BioFrame';

var
  Started: Boolean;

function Ready: Boolean;
begin
  Result := Started;
end;

function DataDir: String;
begin
  Result := ExpandConstant('{commonappdata}\BioFrame');
end;

{ Esegue un programma nascosto e ne aspetta la fine; -1 se non parte }
function RunHidden(const FileName, Params: String): Integer;
begin
  if not Exec(FileName, Params, '', SW_HIDE, ewWaitUntilTerminated, Result) then Result := -1;
  Log(FileName + ' ' + Params + ' -> ' + IntToStr(Result));
end;

function Sys(const Name: String): String;
begin
  Result := ExpandConstant('{sys}\') + Name;
end;

function ServiceExists: Boolean;
begin
  Result := RunHidden(Sys('sc.exe'), 'query ' + Service) = 0;
end;

{ La rimozione ha effetto quando nessuno usa il servizio: si aspetta fino a 30 secondi }
function RemoveService: Boolean;
var
  I: Integer;
begin
  if ServiceExists then
  begin
    RunHidden(Sys('net.exe'), 'stop ' + Service);
    RunHidden(Sys('sc.exe'), 'delete ' + Service);
    for I := 1 to 30 do
    begin
      if not ServiceExists then break;
      Sleep(1000);
    end;
  end;
  Result := not ServiceExists;
end;

{ La 1.0.0 si installava per il singolo utente: si cerca in tutti gli utenti collegati }
function OldVersionInstalled: Boolean;
var
  Users, Keys: TArrayOfString;
  I, J: Integer;
  Base, Name, Publisher: String;
begin
  Result := False;
  if not RegGetSubkeyNames(HKEY_USERS, '', Users) then exit;
  for I := 0 to GetArrayLength(Users) - 1 do
  begin
    Base := Users[I] + '\Software\Microsoft\Windows\CurrentVersion\Uninstall';
    if not RegGetSubkeyNames(HKEY_USERS, Base, Keys) then continue;
    for J := 0 to GetArrayLength(Keys) - 1 do
      if RegQueryStringValue(HKEY_USERS, Base + '\' + Keys[J], 'DisplayName', Name) and
         RegQueryStringValue(HKEY_USERS, Base + '\' + Keys[J], 'Publisher', Publisher) and
         (Pos('BioFrame', Name) = 1) and (Publisher = 'DevTub') then
        Result := True;
  end;
end;

function PortBusy: Boolean;
begin
  Result := RunHidden(Sys('WindowsPowerShell\v1.0\powershell.exe'),
    '-NoProfile -Command "if (Get-NetTCPConnection -LocalPort 48731 -State Listen -ErrorAction SilentlyContinue) { exit 7 }"') = 7;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if OldVersionInstalled then
    Result := 'Su questo computer c''è ancora la prima versione di BioFrame.' + #13#10 +
      'Disinstallala da Impostazioni di Windows, App, poi riavvia questa installazione.'
  else if not RemoveService then
    Result := 'Non riesco a fermare BioFrame. Riavvia il computer e riprova.'
  else if PortBusy then
    Result := 'Un altro programma usa la porta 48731, che serve a BioFrame. ' +
      'Se è aperta la prima versione di BioFrame chiudila e disinstallala, poi riprova. Altrimenti contatta DevTub.';
end;

{ Accesso ai dati solo per Windows, amministratori e servizio (LocalService) }
function ProtectData: Boolean;
var
  Dir: String;
begin
  Dir := '"' + DataDir + '"';
  Result := (RunHidden(Sys('icacls.exe'), Dir + ' /setowner *S-1-5-32-544 /T /Q') = 0) and
    (RunHidden(Sys('icacls.exe'), Dir + ' /reset /T /Q') = 0) and
    (RunHidden(Sys('icacls.exe'), Dir + ' /inheritance:r /grant:r *S-1-5-18:(OI)(CI)F *S-1-5-32-544:(OI)(CI)F *S-1-5-19:(OI)(CI)M /Q') = 0);
end;

function StartService: String;
var
  Node, Runtime: String;
begin
  Node := ExpandConstant('{app}\node\node.exe');
  Runtime := ExpandConstant('{app}\runtime\');
  if not (ForceDirectories(DataDir + '\dati') and ForceDirectories(DataDir + '\copie') and ForceDirectories(DataDir + '\log')) then
    Result := 'Non riesco a creare la cartella dei dati.'
  else if not ProtectData then
    Result := 'Non riesco a proteggere la cartella dei dati.'
  else if RunHidden(Node, '"' + Runtime + 'servizio.mjs" "' + ExpandConstant('{app}') + '" "' + DataDir + '"') <> 0 then
    Result := 'Non riesco a configurare il servizio.'
  else if RunHidden(ExpandConstant('{app}\servizio\BioFrame.exe'), 'install') <> 0 then
    Result := 'Non riesco a installare il servizio.'
  else if RunHidden(Sys('net.exe'), 'start ' + Service) <> 0 then
    Result := 'Il servizio non si avvia.'
  else if RunHidden(Node, '"' + Runtime + 'attendi.mjs"') <> 0 then
    Result := 'BioFrame è installato ma non risponde. Riavvia il computer e riprova ad aprirlo.'
  else
    Result := '';
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  Problem: String;
begin
  if CurStep <> ssPostInstall then exit;
  WizardForm.StatusLabel.Caption := 'Avvio di BioFrame...';
  Problem := StartService;
  Started := Problem = '';
  if not Started then
  begin
    Log('Problema: ' + Problem);
    SuppressibleMsgBox(Problem + #13#10#13#10 + 'Per l''assistenza servono questi registri:' + #13#10 +
      ExpandConstant('{log}') + #13#10 + DataDir + '\log', mbError, MB_OK, IDOK);
  end;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if CurUninstallStep = usUninstall then
  begin
    { Toglie l'indirizzo Tailscale solo se è quello di BioFrame }
    RunHidden(ExpandConstant('{app}\node\node.exe'), '"' + ExpandConstant('{app}\runtime\remoto.mjs') + '" --disattiva');
    RemoveService;
  end;
  if (CurUninstallStep = usPostUninstall) and DirExists(DataDir) then
    SuppressibleMsgBox('BioFrame è stato disinstallato. I dati sono rimasti in:' + #13#10 + DataDir + #13#10#13#10 +
      'Servono se lo reinstalli. Per eliminarli, un amministratore può cancellare quella cartella.', mbInformation, MB_OK, IDOK);
end;
