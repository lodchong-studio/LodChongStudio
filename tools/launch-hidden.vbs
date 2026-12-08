' Launches LodChong Studio with no visible black console window (replacing any running instance).
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
here = fso.GetParentFolderName(WScript.ScriptFullName)
cmd = """" & here & "\lc-internal.bat"" --replace"
sh.Run cmd, 0, False
