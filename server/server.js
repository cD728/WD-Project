const http = require('node:http')
const { MongoClient } = require('mongodb')
const { WebSocketServer } = require('ws')
const { handleApiRoute } = require('./src/api.js')
const { verifyUserToken } = require('./src/crypto.js')
const { handleWebsocket } = require('./src/websocket.js')

const HOST = process.env.HOST || "127.0.0.1"
const PORT = process.env.PORT || 3000
const DATABASE = process.env.DB || "WDTetris"

const client = new MongoClient('mongodb://localhost:27017')
const db = client.db(DATABASE)

const server = http.createServer(httpMain)
server.on('upgrade', websocketMain)
const websocket = new WebSocketServer({ noServer: true })
websocket.on('connection', handleWebsocket)

function httpMain(request, response) {
    try {
        const url = new URL(request.url, "http://" + request.headers.host)
        const path = url.pathname.endsWith("/") ? url.pathname : url.pathname + "/"

        handleApiRoute(request, response, path, db)
    } catch (error) {
        console.error(error)

        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    "message": "An unexpected error ocurred",
                    "status_code": 500
        }))
    }
}

function websocketMain(request, socket, head) {
    const url = new URL(request.url, "ws://" + request.headers.host)
    const token = url.searchParams.get('token')

    if (token === null) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n')
        socket.destroy()

        return
    }

    const { err, token_data } = verifyUserToken(token)

    if (err !== undefined) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n')
        socket.destroy()

        return
    }

    websocket.handleUpgrade(request, socket, head, (ws) => {
        websocket.emit('connection', ws, request, token_data, db)
    })
}


async function main() {
    process.on('SIGINT', async () => {
        await client.close()
        websocket.close()
        server.close()
        process.exit()
    })

    await client.connect()

    server.listen(PORT, HOST, () => {
        console.log(`Server started on ${HOST}:${PORT}`)
    })
}

main()
