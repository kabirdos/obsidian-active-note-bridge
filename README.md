# Active Note Bridge

A tiny Obsidian plugin that writes the **path of the note you're currently viewing** to a temp file, so a terminal — or an AI coding agent like [Claude Code](https://www.anthropic.com/claude-code) — can know which note you mean when you say "this note."

It's the missing link for an "AI sidekick inside Obsidian" workflow: keep a terminal open next to your notes, click any note, and tell your agent to work on _this note_ — no copy-pasting paths.

## What it does

On every note focus change (`active-leaf-change`, `file-open`, and on layout-ready), it writes a small file containing two lines:

```
/absolute/path/to/Vault/Folder/Note.md
Folder/Note.md
```

Line 1 is the absolute path; line 2 is the vault-relative path. When focus moves to a non-file pane (like an embedded terminal), it **keeps the last note** rather than clearing it — so your agent can still resolve "this note" after you switch focus to the terminal.

## Where the file is written

The output path is **configurable** in the plugin settings. The default is per-platform:

| Platform      | Default path                                                                                  |
| ------------- | --------------------------------------------------------------------------------------------- |
| macOS / Linux | `/tmp/obsidian-active-note`                                                                   |
| Windows       | `%TEMP%\obsidian-active-note` (e.g. `C:\Users\<you>\AppData\Local\Temp\obsidian-active-note`) |

Open **Settings → Active Note Bridge** to see the exact "Currently writing to:" path, or set your own absolute path. Tip: for a setup you share across machines, set the **same explicit path** in settings on each machine so your agent config can reference one fixed location regardless of OS.

## Installation

### Via BRAT (recommended — gets auto-updates)

1. Install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin from Obsidian's community store.
2. In BRAT: **Add beta plugin** → paste this repo's URL: `https://github.com/kabirdos/obsidian-active-note-bridge`
3. Enable **Active Note Bridge** in Settings → Community plugins.

### Manual

1. Download `manifest.json` and `main.js` from the [latest release](https://github.com/kabirdos/obsidian-active-note-bridge/releases/latest).
2. Put them in `<your-vault>/.obsidian/plugins/active-note-bridge/`.
3. Reload Obsidian (or toggle the plugin) and enable it in Settings → Community plugins.

## Using it with an AI agent

Point your agent at the temp file. For example, in a Claude Code `CLAUDE.md`:

> When I say "this note", "the current note", or "the note I'm looking at", resolve it from `/tmp/obsidian-active-note`. Line 1 is the absolute path; line 2 is the vault-relative path. Resolve it once per request and don't re-read it mid-task (it's a single global pointer that changes when I switch notes).

On Windows, swap that path for the one shown in the plugin settings.

### No silent switching mid-task

The temp file is a single global pointer — it always reflects whatever note has focus _right now_. That's deliberate, but it means a naive agent could quietly retarget itself if you click a different note while it's still working.

The recommended convention above avoids that: the agent **resolves the path once when a request first refers to "this note," states it back to you, and freezes it for the rest of that request** — it does not re-read the file mid-task. So if you switch notes in Obsidian while the agent is working, it keeps acting on the note you originally pointed it at, rather than silently jumping to the new one. Each _new_ request re-reads the file fresh, so you can still point it at a different note between requests.

(The plugin helps here too: when focus moves to a non-file pane like an embedded terminal, it **keeps the last note** instead of clearing the pointer — so the agent can still resolve "this note" after you click into the terminal.)

## A note on privacy

This plugin writes the path of your active note to a file **outside the vault** (a system temp directory by default), which is readable by other processes on your machine. That's intentional — it's how the terminal/agent reads it — but be aware of it on shared machines. It writes only the file _path_, never the note's contents.

## Notes

- Desktop-only (`isDesktopOnly: true`) — it relies on Node's `fs`/`os`/`path`, which aren't available on Obsidian mobile.

## License

[MIT](./LICENSE)
