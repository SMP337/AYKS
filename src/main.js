const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const log = require("electron-log");
const { autoUpdater } = require("electron-updater");

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 700,
    backgroundColor: "#0b1020",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  if (!app.isPackaged) {
    mainWindow.webContents.openDevTools({ mode: "detach" });
  }
}

function setupAutoUpdate() {
  // Auto update only makes sense for packaged builds published to GitHub Releases.
  if (!app.isPackaged) return;

  autoUpdater.logger = log;
  autoUpdater.logger.transports.file.level = "info";

  autoUpdater.on("checking-for-update", () => log.info("Checking for update..."));
  autoUpdater.on("update-available", (info) => log.info("Update available:", info?.version));
  autoUpdater.on("update-not-available", () => log.info("No update available"));
  autoUpdater.on("error", (err) => log.error("Auto update error:", err));
  autoUpdater.on("download-progress", (p) => {
    log.info(`Download ${Math.round(p.percent)}% (${p.transferred}/${p.total})`);
    mainWindow?.webContents.send("update:progress", {
      percent: p.percent,
      transferred: p.transferred,
      total: p.total
    });
  });
  autoUpdater.on("update-downloaded", (info) => {
    log.info("Update downloaded:", info?.version);
    mainWindow?.webContents.send("update:downloaded", { version: info?.version });
  });

  // Small delay so the window is visible before any UI messages.
  setTimeout(() => {
    autoUpdater.checkForUpdatesAndNotify().catch((e) => log.error("checkForUpdatesAndNotify failed:", e));
  }, 1500);
}

app.whenReady().then(() => {
  createWindow();
  setupAutoUpdate();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("app:getVersion", () => app.getVersion());

ipcMain.handle("update:quitAndInstall", () => {
  if (!app.isPackaged) return { ok: false, reason: "not_packaged" };
  autoUpdater.quitAndInstall();
  return { ok: true };
});

