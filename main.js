const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#0a0a0f',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    titleBarStyle: 'default',
    icon: path.join(__dirname, 'icon.png'),
    show: false
  });

  mainWindow.loadFile('index.html');
  
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// Handle file dialog
ipcMain.handle('select-files', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile', 'multiSelections'],
    title: 'Select Files to Rename',
    filters: [
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  
  if (result.canceled) {
    return { canceled: true };
  }
  
  const files = result.filePaths.map(filePath => {
    const parsed = path.parse(filePath);
    return {
      path: filePath,
      name: parsed.name,
      ext: parsed.ext.replace('.', ''),
      dir: parsed.dir,
      fullName: parsed.base
    };
  });
  
  return { canceled: false, files };
});

// Handle folder dialog
ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: 'Select Folder'
  });
  
  if (result.canceled) {
    return { canceled: true };
  }
  
  const folderPath = result.filePaths[0];
  const files = fs.readdirSync(folderPath)
    .filter(file => fs.statSync(path.join(folderPath, file)).isFile())
    .map(file => {
      const filePath = path.join(folderPath, file);
      const parsed = path.parse(filePath);
      return {
        path: filePath,
        name: parsed.name,
        ext: parsed.ext.replace('.', ''),
        dir: parsed.dir,
        fullName: parsed.base
      };
    });
  
  return { canceled: false, files };
});

// Handle rename operation
ipcMain.handle('rename-files', async (event, renameOperations) => {
  const results = [];
  
  for (const operation of renameOperations) {
    try {
      const oldPath = operation.oldPath;
      const newPath = operation.newPath;
      
      // Check if file exists
      if (!fs.existsSync(oldPath)) {
        results.push({
          success: false,
          oldPath,
          error: 'File not found'
        });
        continue;
      }
      
      // Check if new path already exists
      if (fs.existsSync(newPath) && oldPath !== newPath) {
        results.push({
          success: false,
          oldPath,
          newPath,
          error: 'A file with this name already exists'
        });
        continue;
      }
      
      // Rename the file
      fs.renameSync(oldPath, newPath);
      
      results.push({
        success: true,
        oldPath,
        newPath
      });
    } catch (error) {
      results.push({
        success: false,
        oldPath: operation.oldPath,
        error: error.message
      });
    }
  }
  
  return results;
});
