const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('slate', { frameless: true, drive: {
  status: () => ipcRenderer.invoke('drive:status'), connect: () => ipcRenderer.invoke('drive:connect'),
  token: () => ipcRenderer.invoke('drive:token'), disconnect: () => ipcRenderer.invoke('drive:disconnect') } })
