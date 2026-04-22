const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("ayks", {
  getVersion: () => ipcRenderer.invoke("app:getVersion"),
  quitAndInstall: () => ipcRenderer.invoke("update:quitAndInstall"),
  onUpdateProgress: (cb) => {
    ipcRenderer.on("update:progress", (_evt, payload) => cb(payload));
    return () => ipcRenderer.removeAllListeners("update:progress");
  },
  onUpdateDownloaded: (cb) => {
    ipcRenderer.on("update:downloaded", (_evt, payload) => cb(payload));
    return () => ipcRenderer.removeAllListeners("update:downloaded");
  }
});

