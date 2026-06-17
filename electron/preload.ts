import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  openVideoDialog: (): Promise<string[] | null> =>
    ipcRenderer.invoke('dialog:openVideo'),

  openTransitionDialog: (): Promise<string | null> =>
    ipcRenderer.invoke('dialog:openTransitionClip'),

  saveFileDialog: (): Promise<string | null> =>
    ipcRenderer.invoke('dialog:saveFile'),

  readFileAsBlobUrl: async (filePath: string): Promise<string | null> => {
    const result = await ipcRenderer.invoke('app:readFileBase64', filePath);
    if (!result.success) return null;
    const bytes = Uint8Array.from(atob(result.data), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: result.mime });
    return URL.createObjectURL(blob);
  },

  renderVideo: (options: any): Promise<{ success: boolean; outputPath?: string; error?: string }> =>
    ipcRenderer.invoke('ffmpeg:render', options),

  onRenderProgress: (callback: (data: { percent: number; message: string }) => void) => {
    const handler = (_event: any, data: { percent: number; message: string }) => callback(data);
    ipcRenderer.on('ffmpeg:progress', handler);
    return () => ipcRenderer.removeListener('ffmpeg:progress', handler);
  },
});
