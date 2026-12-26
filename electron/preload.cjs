const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("auralith", {
  getHealth: () => ipcRenderer.invoke("auralith:health"),
});