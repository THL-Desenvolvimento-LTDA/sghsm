/**
 * The preload script runs before the renderer process is loaded, and has
 * access to both renderer globals (e.g. `window` and `document`) and a Node.js
 * environment.
 *
 * https://www.electronjs.org/docs/tutorial/tutorial-preload
 */

import {contextBridge} from 'electron'

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electron', {
  // Add any custom APIs you want to expose to the renderer process here
})

