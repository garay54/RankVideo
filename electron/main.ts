import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import { renderVideo, RenderOptions } from './ffmpeg';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  const isDev = !app.isPackaged;

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'RankVideo',
    backgroundColor: '#111827',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: !isDev,
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

ipcMain.handle('dialog:openVideo', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Seleccionar videos',
    filters: [{ name: 'Videos', extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm'] }],
    properties: ['openFile', 'multiSelections'],
  });
  return result.canceled ? null : result.filePaths;
});

ipcMain.handle('dialog:openTransitionClip', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Seleccionar clip de transición',
    filters: [{ name: 'Videos', extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm'] }],
    properties: ['openFile'],
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('dialog:saveFile', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Guardar video exportado',
    defaultPath: 'ranking-video.mp4',
    filters: [{ name: 'MP4 Video', extensions: ['mp4'] }],
  });
  return result.canceled ? null : result.filePath;
});

ipcMain.handle('app:readFileBase64', async (_event, filePath: string) => {
  try {
    const data = fs.readFileSync(filePath);
    return { success: true, data: data.toString('base64'), mime: 'video/mp4' };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('ffmpeg:render', async (_event, options: RenderOptions) => {
  if (!mainWindow) throw new Error('No hay ventana activa');

  // Ask user where to save
  const saveResult = await dialog.showSaveDialog(mainWindow, {
    title: 'Guardar video exportado',
    defaultPath: 'ranking-video.mp4',
    filters: [{ name: 'MP4 Video', extensions: ['mp4'] }],
  });

  if (saveResult.canceled || !saveResult.filePath) {
    return { success: false, error: 'Exportación cancelada' };
  }

  const outputPath = saveResult.filePath;

  await renderVideo(
    { ...options, outputPath },
    (percent, message) => {
      mainWindow?.webContents.send('ffmpeg:progress', { percent, message });
    }
  );

  return { success: true, outputPath };
});
