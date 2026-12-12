const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('femboy', {
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized')
  },
  config: {
    get: () => ipcRenderer.invoke('config:get'),
    set: (data) => ipcRenderer.invoke('config:set', data)
  },
  shell: {
    openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url)
  },
  dialog: {
    pickFolder: () => ipcRenderer.invoke('dialog:pickFolder')
  },
  backgrounds: {
    list: () => ipcRenderer.invoke('backgrounds:list')
  },
  models: {
    list: (payload) => ipcRenderer.invoke('models:list', payload)
  },
  chat: {
    request: (payload) => ipcRenderer.invoke('chat:request', payload),
    onChunk: (callback) => {
      const listener = (_event, data) => callback(data);
      ipcRenderer.on('chat:chunk', listener);
      return () => ipcRenderer.removeListener('chat:chunk', listener);
    }
  }
});
