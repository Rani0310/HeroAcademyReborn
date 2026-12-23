# Extracted/

Nothing in this folder shipped with the game. Everything else under
`data/` is the Steam build exactly as it came; every file here was
derived from a shipped file by a script in `re/scripts/`, and is listed
below with where it came from and how to regenerate it.

## Cursor.png

The gauntlet cursor, 32x32 RGBA, hotspot (0, 0) (the fingertip, top-left).

- **Source:** `HeroAcademySteam/HeroAcademy.exe`, Win32 resource
  `RT_GROUP_CURSOR` 113 -> `RT_CURSOR` 23. Pixels copied exactly, not resized.
- **Regenerate:** `python3 re/scripts/extract_cursor.py`
- **Original use:** the window-class cursor of the Windows build's splash
  screen, message-box popup and progress HUD. The main window and the
  cocos2d board view use the stock arrow. The remake uses it everywhere.
