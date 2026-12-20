const http = require('node:http')
const { MongoClient, ObjectId } = require('mongodb')
const { WebSocketServer } = require('ws')
const { handleApiRoute } = require('./src/api.js')
const { verifyUserToken } = require('./src/crypto.js')
const { Tetris } = require('./src/tetris.js')

const HOST = process.env.HOST || "127.0.0.1"
const PORT = process.env.PORT || 3000
const DATABASE = process.env.DB || "WDTetris"

const client = new MongoClient('mongodb://localhost:27017')
const db = client.db(DATABASE)

const server = http.createServer(httpMain)
const websocket = new WebSocketServer({ noServer: true })
server.on('upgrade', websocketMain)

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

function debugPrintBoard(board) {
    for (const row of board) {
        console.log(row.join(""))
    }
}

function checkBoards(board0, board1) {
    for (const row in board0) {
        for (const cell in board0[row]) {
            if (board0[row][cell] !== board1[row][cell]) {
                return false
            }
        }
    }

    return true
}

websocket.on('connection', (websocket, request, token_data) => {
    let tetris = undefined
    let time = undefined

    websocket.on('error', console.error)

    websocket.on('message', async (buffer) => {
        const message = buffer.toString()

        let message_json = undefined

        try {
            message_json = JSON.parse(message)
        } catch (error) {
            console.error(error)

            websocket.send(JSON.stringify({
                message: "Invalid message",
                status: 400,
            }))

            websocket.close()
            return
        }

        if (tetris === undefined) {
            if (message_json.game === "solo") {
                const game_seed = Math.floor(Math.random() * 2 ** 32)

                websocket.send(JSON.stringify({
                    game_seed
                }))

                tetris = new Tetris(game_seed)
                time = Date.now()
            } else {
                websocket.send(JSON.stringify({
                    message: "Unknown game",
                    status: 400,
                }))

                websocket.close()
            }
        } else {
            const {move, board} = message_json

            if (move === "rotateLeft") {
                tetris.rotateLeft()
            } else if (move === "rotateRight") {
                tetris.rotateRight()
            } else if (move === "moveLeft") {
                tetris.moveLeft()
            } else if (move === "moveRight") {
                tetris.moveRight()
            } else if (move === "moveDown") {
                tetris.moveDown()
            } else if (move === "hardDrop") {
                tetris.hardDrop()
            } else if (move === "holdPiece") {
                tetris.holdPiece()
            }

            const server_board = tetris.drawGhost() || tetris.serializeBoard()

            const is_user_cheating = !checkBoards(board, server_board)

            if (is_user_cheating) {
                websocket.send(JSON.stringify({
                    message: "Invalid move detected",
                    status: 400
                }))

                websocket.close()
                return
            }

            if (tetris.game_over) {
                const time_taken = Date.now() - time
                websocket.send(JSON.stringify({
                    message: "Game over",
                    status: 200,
                    level: tetris.level,
                    score: tetris.score,
                    time: time_taken,
                }))

                websocket.close()

                const solo_matches_collection = db.collection("solo_matches")
                await solo_matches_collection.insertOne({
                    player_id: new ObjectId(token_data.user_id),
                    lines: -1,
                    level: tetris.level,
                    score: tetris.score,
                    time: time_taken,
                    date: new Date(time)
                })

                const rankings_collection = db.collection("rankings")
                const result = await rankings_collection.updateOne({
                    user_id: new ObjectId(token_data.user_id),
                    $or: [{
                        solo: {
                            $exists: false
                        }
                    },{
                        solo: {
                            $lt: tetris.score
                        }
                    }]
                }, {
                    $set: {
                        solo: tetris.score
                    }
                })

                return
            }
        }
    })

    websocket.on('close', (buffer) => {
    })
})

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
        websocket.emit('connection', ws, request, token_data)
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
