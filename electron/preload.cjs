const { contextBridge, ipcRenderer } = require("electron");



contextBridge.exposeInMainWorld("auralith", {
  

  selectWorkspace: () => ipcRenderer.invoke("workspace:select"),

  readDirectory: (targetPath) =>
    ipcRenderer.invoke("workspace:read", targetPath),

  restoreWorkspace: (savedPath) =>
    ipcRenderer.invoke("workspace:restore", savedPath),

  getVersion: () => ipcRenderer.invoke("app:get-version"),

 

  openBrowser: (profileId, initialUrl, bounds) =>
    ipcRenderer.invoke("browser:open", profileId, initialUrl, bounds),

  navigateBrowser: (targetUrl) =>
    ipcRenderer.invoke("browser:navigate", targetUrl),

  browserBack: () =>
    ipcRenderer.invoke("browser:back"),

  browserForward: () =>
    ipcRenderer.invoke("browser:forward"),

  reloadBrowser: () =>
    ipcRenderer.invoke("browser:reload"),

  setBrowserBounds: (bounds) =>
    ipcRenderer.invoke("browser:set-bounds", bounds),

  setBrowserVisible: (visible) =>
    ipcRenderer.invoke("browser:set-visible", visible),

  closeBrowser: () =>
    ipcRenderer.invoke("browser:close"),
});