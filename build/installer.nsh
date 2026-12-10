; DBD Kovax Tools -- installer additions.
;
; When updating, the old version is often still open (people click the
; update notice, download the new installer and run it straight away).
; The default installer then stops with "DBD Kovax Tools cannot be
; closed, please close it manually", which a lot of people don't
; understand. Instead, close it ourselves: first politely, then by force
; if it's still running, and carry on with the install.
;
; Only the app's own program is closed (no /T): the installer is started
; by the app, so closing "the app and everything it started" could close
; the installer itself. What the app starts (the clip recorder) closes
; by itself together with the app.
!macro customCheckAppRunning
  nsExec::Exec `taskkill /IM "${APP_EXECUTABLE_FILENAME}"`
  Pop $0
  Sleep 1500
  nsExec::Exec `taskkill /F /IM "${APP_EXECUTABLE_FILENAME}"`
  Pop $0
  Sleep 800
!macroend
