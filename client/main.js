const { app, BrowserWindow, net, ipcMain } = require('electron')
const path = require('path')

const SERVER = process.env.SERVER || "localhost:3000"

let window = undefined

ipcMain.on("close-app", () => {
    app.quit()
})

async function fetch(_, path, options) {
    let result = undefined

    try {
        result = await net.fetch("http://" + SERVER + path, options)
    } catch {
        return
    }

    if (!result.ok) {
        return
    }

    return await result.json()
}

function getServer() {
    return SERVER
}

function createWindow() {
    window = new BrowserWindow({
        webPreferences: {
            preload: path.join(__dirname, 'window/renderer.js'),
            contextIsolation: true
        },
        width: 1000, height: 700,
    })

    window.loadFile('window/index.html')
}

app.whenReady().then(() => {
    ipcMain.handle('fetch', fetch)
    ipcMain.handle('getServer', getServer)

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

ipcMain.handle("set-fullscreen", (event, fullscreen) => {
    const win = BrowserWindow.fromWebContents(event.sender)

    if (win) {
        win.setFullScreen(Boolean(fullscreen))
    }

    return win ? win.isFullScreen() : false
})