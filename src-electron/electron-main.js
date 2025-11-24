/**
 * This file is used specifically and only for development. It enables the use of
 * ES6+ features in the main Electron process and runs the app in development
 * mode with hot-reload capabilities.
 */

import {app, BrowserWindow} from 'electron'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The following code is for development only and will be removed in production
const appUrl = process.env.APP_URL || 'http://localhost:9000'

let mainWindow

function createWindow () {
  /**
   * Initial window options
   */
  const webPreferences = {
    // Use plugin to proxy CORS requests
    webSecurity: true
  }

  // More info: https://v2.quasar.dev/quasar-cli-vite/developing-electron-apps/electron-preload-script
  if (process.env.QUASAR_ELECTRON_PRELOAD) {
    webPreferences.preload = path.resolve(__dirname, process.env.QUASAR_ELECTRON_PRELOAD)
  }

  mainWindow = new BrowserWindow({
    width: 1024,
    height: 768,
    useContentSize: true,
    webPreferences
  })

  mainWindow.loadURL(appUrl)

  if (process.env.DEBUGGING) {
    // if on DEV or Production with debug enabled
    mainWindow.webContents.openDevTools()
  } else {
    // we're on production; no access to devtools pls
    mainWindow.webContents.on('devtools-opened', () => {
    })
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  // On macOS, it is common for applications and their menu bar
  // to stay active until the user quits explicitly with Cmd + Q
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

