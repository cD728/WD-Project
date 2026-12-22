const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld("electron", {
    fetch: (path, options) => ipcRenderer.invoke('fetch', path, options),
    getServer: () => ipcRenderer.invoke('getServer'),
    closeApp: () => ipcRenderer.send("close-app"),
    setFullscreen: (fullscreen) => ipcRenderer.invoke("set-fullscreen", fullscreen)
})
