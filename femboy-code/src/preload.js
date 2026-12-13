const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('femboy', {
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    onMaximizedChange: (callback) => {
      const listener = (_event, value) => callback(value);
      ipcRenderer.on('window:maximized-change', listener);
      return () => ipcRenderer.removeListener('window:maximized-change', listener);
    }
  },
  app: {
    getInfo: () => ipcRenderer.invoke('app:getInfo'),
    setZoomFactor: (factor) => ipcRenderer.invoke('app:setZoomFactor', factor)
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
  fs: {
    listDir: (payload) => ipcRenderer.invoke('fs:listDir', payload),
    readFile: (payload) => ipcRenderer.invoke('fs:readFile', payload),
    writeFile: (payload) => ipcRenderer.invoke('fs:writeFile', payload),
    editFile: (payload) => ipcRenderer.invoke('fs:editFile', payload),
    search: (payload) => ipcRenderer.invoke('fs:search', payload),
    runCommand: (payload) => ipcRenderer.invoke('fs:runCommand', payload),
    remove: (payload) => ipcRenderer.invoke('fs:remove', payload)
  },
  updates: {
    check: () => ipcRenderer.invoke('updates:check'),
    install: () => ipcRenderer.invoke('updates:install'),
    onProgress: (callback) => {
      const listener = (_event, data) => callback(data);
      ipcRenderer.on('updates:progress', listener);
      return () => ipcRenderer.removeListener('updates:progress', listener);
    }
  },
  chat: {
    request: (payload) => ipcRenderer.invoke('chat:request', payload),
    requestOnce: (payload) => ipcRenderer.invoke('chat:requestOnce', payload),
    abort: (requestId) => ipcRenderer.invoke('chat:abort', requestId),
    onChunk: (callback) => {
      const listener = (_event, data) => callback(data);
      ipcRenderer.on('chat:chunk', listener);
      return () => ipcRenderer.removeListener('chat:chunk', listener);
    }
  }
});
