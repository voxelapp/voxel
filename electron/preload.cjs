const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('slate', { drive: {
  status: () => ipcRenderer.invoke('drive:status'), connect: () => ipcRenderer.invoke('drive:connect'),
  token: () => ipcRenderer.invoke('drive:token'), disconnect: () => ipcRenderer.invoke('drive:disconnect') } })
