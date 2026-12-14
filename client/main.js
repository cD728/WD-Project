const { app, BrowserWindow } = require('electron')
const path = require('path')

function createWindow() {
    let window = new BrowserWindow({
        webPreferences: {
            preload: path.join(__dirname, 'window/renderer.js'),
            contextIsolation: true
        },
        width: 1000, height: 700,
        // titleBarStyle: 'hidden',
        // titleBarOverlay: {
        //      symbolColor: '#FFF',
        //      color: '#2b252c',
        //      height: 10
        // }
    })

    console.log("asd: " + app.getPath("userData"))
    window.loadFile('window/index.html')
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
