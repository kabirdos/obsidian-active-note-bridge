"use strict";

const {
  Plugin,
  PluginSettingTab,
  Setting,
  FileSystemAdapter,
} = require("obsidian");
const fs = require("fs");
const path = require("path");
const os = require("os");

// Platform-aware default so it works out of the box everywhere:
//   - macOS / Linux keep the well-known /tmp path (predictable, easy to read
//     from a terminal or agent).
//   - Windows has no /tmp, so fall back to the user's temp dir, e.g.
//     C:\Users\<you>\AppData\Local\Temp\obsidian-active-note
function defaultOutputPath() {
  if (process.platform === "win32") {
    return path.join(os.tmpdir(), "obsidian-active-note");
  }
  return "/tmp/obsidian-active-note";
}

const DEFAULT_SETTINGS = {
  // Empty means "use the per-platform default". Set an absolute path to override.
  outputPath: "",
};

module.exports = class ActiveNoteBridge extends Plugin {
  async onload() {
    await this.loadSettings();
    this.addSettingTab(new ActiveNoteBridgeSettingTab(this.app, this));

    const update = this.writeActiveNote.bind(this);
    this.registerEvent(this.app.workspace.on("active-leaf-change", update));
    this.registerEvent(this.app.workspace.on("file-open", update));
    this.app.workspace.onLayoutReady(update);
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  resolveOutputPath() {
    const configured = (this.settings.outputPath || "").trim();
    return configured.length ? configured : defaultOutputPath();
  }

  writeActiveNote() {
    // Keep the last known note when focus moves to a non-file pane
    // (e.g. the terminal) -- do not clear the file.
    const file = this.app.workspace.getActiveFile();
    if (!file) return;

    let absPath = file.path;
    const adapter = this.app.vault.adapter;
    if (adapter instanceof FileSystemAdapter) {
      absPath = path.join(adapter.getBasePath(), file.path);
    }
    const content = absPath + "\n" + file.path + "\n";
    const outputFile = this.resolveOutputPath();
    try {
      fs.writeFileSync(outputFile, content);
    } catch (e) {
      console.error("Active Note Bridge: failed to write", outputFile, e);
    }
  }
};

class ActiveNoteBridgeSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Output file path")
      .setDesc(
        "Absolute path where the active note's location is written. " +
          "Leave blank to use the per-platform default. " +
          "Currently writing to: " +
          this.plugin.resolveOutputPath(),
      )
      .addText((text) =>
        text
          .setPlaceholder(defaultOutputPath())
          .setValue(this.plugin.settings.outputPath)
          .onChange(async (value) => {
            this.plugin.settings.outputPath = value;
            await this.plugin.saveSettings();
            this.plugin.writeActiveNote();
            // Refresh the "Currently writing to:" line.
            this.display();
          }),
      );
  }
}
