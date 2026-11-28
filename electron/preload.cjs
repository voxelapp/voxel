const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('slate', { frameless: true, chrome: (c, s) => ipcRenderer.send('theme:chrome', c, s), pdf: (html, name) => ipcRenderer.invoke('pdf:save', html, name), drive: {
  status: () => ipcRenderer.invoke('drive:status'), connect: () => ipcRenderer.invoke('drive:connect'),
  token: () => ipcRenderer.invoke('drive:token'), disconnect: () => ipcRenderer.invoke('drive:disconnect') } })
