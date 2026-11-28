const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('vx', {
  install: () => ipcRenderer.invoke('install'),
  launch: () => ipcRenderer.invoke('launch'),
  close: () => ipcRenderer.invoke('close'),
  open: (u) => ipcRenderer.invoke('open', u),
  onState: (fn) => ipcRenderer.on('state', (_e, s) => fn(s)),
})
