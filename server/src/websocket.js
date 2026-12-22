const EventEmitter = require('events')
const { ObjectId } = require('mongodb')
const { Tetris } = require('./tetris.js')

INITIAL_ELO = 100

function calculateNewElo(host_elo, joiner_elo, host_lost) {
    if (host_lost) {
        return {
            host_result: -10,
            joiner_result: +10,
        }
    } else {
        return {
            host_result: +10,
            joiner_result: -10,
        }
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

let on_going_versus_matches = {}

function handleWebsocket (websocket, request, token_data, db) {
    let tetris = undefined
    let time = undefined
    let lobby_code = undefined
    let host = false
    let temp_results = undefined
    let last_total_lines = 0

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

                tetris = new Tetris(game_seed, game_seed)
                time = Date.now()
            } else if (message_json.game === "versus") {
                if (message_json.host === true) {
                    host = true
                    let temp = Math.floor(Math.random() * 2 ** 32).toString(16).padStart(8, '0').toUpperCase()

                    while (temp in on_going_versus_matches) {
                        temp = Math.floor(Math.random() * 2 ** 32).toString(16).padStart(8, '0').toUpperCase()
                    }

                    lobby_code = temp
                    const users_collection = db.collection("users")
                    const user_info = (await users_collection.aggregate([{
                        $match: {
                            _id: new ObjectId(token_data.user_id)
                        }
                    }, {
                        $lookup: {
                            from: "rankings",
                            localField: "_id",
                            foreignField: "user_id",
                            as: "result"
                        }
                    }, {
                        $replaceRoot: {
                            newRoot: {
                                $mergeObjects: [{
                                    $arrayElemAt: ["$result", 0]
                                },
                                    "$$ROOT"
                                ]
                            }
                        }
                    }, {
                        $project: {
                            _id: 0,
                            username: 1,
                            versus: 1
                        }
                    }]).toArray())[0]

                    const host_event = new EventEmitter()
                    host_event.on("update", (data) => {
                        const message_json = JSON.parse(data)

                        if (message_json.start === true) {
                            const seed = Math.floor(Math.random() * 2 ** 32)
                            tetris = new Tetris(on_going_versus_matches[lobby_code].seed, seed)
                            time = Date.now()

                            websocket.send(JSON.stringify({
                                status: 200,
                                seed: on_going_versus_matches[lobby_code].seed,
                                seed_holes: seed,
                                opponent: on_going_versus_matches[lobby_code].joiner_username
                            }))
                        } else if (message_json.board !== undefined) {
                            websocket.send(JSON.stringify({
                                status: 200,
                                opponent_board: message_json.board
                            }))
                        } else if (message_json.stop_game === true) {
                            websocket.send(JSON.stringify({
                                status: 200,
                                stop_game: true
                            }))

                            websocket.close()
                        } else if (message_json.game_over === true) {
                            const time_taken = Date.now() - time
                            let {host_elo, joiner_elo} = on_going_versus_matches[lobby_code]

                            host_elo ||= INITIAL_ELO
                            joiner_elo ||= INITIAL_ELO

                            const {host_result, joiner_result} = calculateNewElo(host_elo, joiner_elo, false)

                            on_going_versus_matches[lobby_code].joiner_event.emit("update", JSON.stringify({
                                game_over: true,
                                final_update: false,
                                joiner_elo,
                                joiner_result,
                                time_taken,
                            }))

                            websocket.send(JSON.stringify({
                                game_over: true,
                                status: 200,
                                elo: host_elo,
                                result: host_result,
                                time_taken
                            }))

                            const { level, score, lines } = message_json

                            const versus_matches_collection = db.collection("versus_matches")
                            versus_matches_collection.insertOne({
                                time: time_taken,
                                player0: {
                                    id: new ObjectId(on_going_versus_matches[lobby_code].host_id),
                                    elo: host_elo,
                                    level: tetris.level,
                                    lines: tetris.total_lines,
                                    result: host_result,
                                    score: tetris.score
                                },
                                player1: {
                                    id: new ObjectId(on_going_versus_matches[lobby_code].joiner_id),
                                    elo: joiner_elo,
                                    level,
                                    lines,
                                    result: joiner_result,
                                    score
                                },
                                date: new Date(time)
                            })

                            const rankings_collection = db.collection("rankings")
                            rankings_collection.updateOne({
                                user_id: new ObjectId(on_going_versus_matches[lobby_code].host_id),
                            }, {
                                $set: {
                                    versus: host_elo + host_result
                                }
                            })
                            rankings_collection.updateOne({
                                user_id: new ObjectId(on_going_versus_matches[lobby_code].joiner_id),
                            }, {
                                $set: {
                                    versus: joiner_elo + joiner_result
                                }
                            })

                            websocket.close()
                        } else if (message_json.final_update === true) {
                            const { level, score, lines, time_taken } = message_json
                            const { host_elo, host_result, joiner_elo, joiner_result } = temp_results

                            const versus_matches_collection = db.collection("versus_matches")
                            versus_matches_collection.insertOne({
                                time: time_taken,
                                player0: {
                                    id: new ObjectId(on_going_versus_matches[lobby_code].host_id),
                                    elo: host_elo,
                                    level: tetris.level,
                                    lines: tetris.total_lines,
                                    result: host_result,
                                    score: tetris.score
                                },
                                player1: {
                                    id: new ObjectId(on_going_versus_matches[lobby_code].joiner_id),
                                    elo: joiner_elo,
                                    level,
                                    lines,
                                    result: joiner_result,
                                    score
                                },
                                date: new Date(time)
                            })

                            const rankings_collection = db.collection("rankings")
                            rankings_collection.updateOne({
                                user_id: new ObjectId(on_going_versus_matches[lobby_code].host_id),
                            }, {
                                $set: {
                                    versus: host_elo + host_result
                                }
                            })
                            rankings_collection.updateOne({
                                user_id: new ObjectId(on_going_versus_matches[lobby_code].joiner_id),
                            }, {
                                $set: {
                                    versus: joiner_elo + joiner_result
                                }
                            })
                        } else if (message_json.send_garbage_lines === true) {
                            websocket.send(JSON.stringify({
                                status: 200,
                                send_garbage_lines: message_json.send_garbage_lines,
                                lines: message_json.lines
                            }))
                        }
                    })

                    on_going_versus_matches[lobby_code] = {
                        host_event,
                        host_id: token_data.user_id,
                        host_username: user_info.username,
                        host_elo: user_info.versus,
                        seed: Math.floor(Math.random() * 2 ** 32)
                    }

                    websocket.send(JSON.stringify({
                        status: 200,
                        lobby_code,
                    }))
                } else if (message_json.lobby_code !== undefined) {
                    if (!(message_json.lobby_code in on_going_versus_matches)) {
                        websocket.send(JSON.stringify({
                            message: "Lobby doesn't exist",
                            status: 404
                        }))

                        websocket.close()

                        return
                    }

                    lobby_code = message_json.lobby_code
                    const users_collection = db.collection("users")
                    const user_info = (await users_collection.aggregate([{
                        $match: {
                            _id: new ObjectId(token_data.user_id)
                        }
                    }, {
                        $lookup: {
                            from: "rankings",
                            localField: "_id",
                            foreignField: "user_id",
                            as: "result"
                        }
                    }, {
                        $replaceRoot: {
                            newRoot: {
                                $mergeObjects: [{
                                    $arrayElemAt: ["$result", 0]
                                },
                                    "$$ROOT"
                                ]
                            }
                        }
                    }, {
                        $project: {
                            _id: 0,
                            username: 1,
                            versus: 1
                        }
                    }]).toArray())[0]

                    const joiner_event = new EventEmitter()
                    joiner_event.on("update", (data) => {
                        const message_json = JSON.parse(data)

                        if (message_json.board !== undefined) {
                            websocket.send(JSON.stringify({
                                status: 200,
                                opponent_board: message_json.board
                            }))
                        } else if (message_json.stop_game === true) {
                            websocket.send(JSON.stringify({
                                status: 200,
                                stop_game: true
                            }))

                            websocket.close()
                        } else if (message_json.game_over === true) {
                            const { joiner_elo, joiner_result, time_taken, final_update } = message_json

                            websocket.send(JSON.stringify({
                                game_over: true,
                                status: 200,
                                elo: joiner_elo,
                                result: joiner_result,
                                time_taken
                            }))

                            if (final_update) {
                                on_going_versus_matches[lobby_code].host_event.emit("update", JSON.stringify({
                                    final_update: true,
                                    level: tetris.level,
                                    score: tetris.score,
                                    lines: tetris.total_lines,
                                    time_taken
                                }))
                            }

                            websocket.close()
                        } else if (message_json.send_garbage_lines === true) {
                            websocket.send(JSON.stringify({
                                status: 200,
                                send_garbage_lines: message_json.send_garbage_lines,
                                lines: message_json.lines
                            }))
                        }
                    })

                    on_going_versus_matches[lobby_code] = {
                        ...on_going_versus_matches[lobby_code],
                        joiner_event,
                        joiner_id: token_data.user_id,
                        joiner_username: user_info.username,
                        joiner_elo: user_info.versus
                    }

                    on_going_versus_matches[lobby_code].host_event.emit("update", JSON.stringify({
                        start: true
                    }))

                    const seed = Math.floor(Math.random() * 2 ** 32)
                    tetris = new Tetris(on_going_versus_matches[lobby_code].seed, seed)
                    time = Date.now()

                    websocket.send(JSON.stringify({
                        status: 200,
                        seed: on_going_versus_matches[lobby_code].seed,
                        seed_holes: seed,
                        opponent: on_going_versus_matches[lobby_code].host_username
                    }))
                } else {
                    websocket.send(JSON.stringify({
                        message: "Invalid parameters",
                        status: 400,
                    }))

                    websocket.close()
                }
            } else {
                websocket.send(JSON.stringify({
                    message: "Unknown game",
                    status: 400,
                }))

                websocket.close()
            }
        } else {
            if (lobby_code === undefined) {
                const {move, lines, board} = message_json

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
                } else if (move === "garbageLine") {
                    tetris.garbageLine(lines)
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
                        game_over: true,
                        status: 200,
                        level: tetris.level,
                        score: tetris.score,
                        time: time_taken,
                    }))

                    websocket.close()

                    const solo_matches_collection = db.collection("solo_matches")
                    await solo_matches_collection.insertOne({
                        player_id: new ObjectId(token_data.user_id),
                        lines: tetris.total_lines,
                        level: tetris.level,
                        score: tetris.score,
                        time: time_taken,
                        date: new Date(time)
                    })

                    const rankings_collection = db.collection("rankings")
                    await rankings_collection.updateOne({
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
            } else {
                const {move, lines, board} = message_json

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
                } else if (move === "garbageLine") {
                    tetris.garbageLine(lines)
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

                if (on_going_versus_matches[lobby_code] === undefined) {
                    return
                }

                const event = host ? on_going_versus_matches[lobby_code].joiner_event : on_going_versus_matches[lobby_code].host_event
                event.emit("update", JSON.stringify({
                    board: server_board
                }))

                if (tetris.total_lines_without_garbage > last_total_lines) {
                    const lines = tetris.total_lines_without_garbage - last_total_lines

                    event.emit("update", JSON.stringify({
                        send_garbage_lines: true,
                        lines
                    }))

                    last_total_lines = tetris.total_lines_without_garbage
                }

                if (tetris.game_over) {
                    const time_taken = Date.now() - time

                    if (host) {
                        let {host_elo, joiner_elo} = on_going_versus_matches[lobby_code]

                        host_elo ||= INITIAL_ELO
                        joiner_elo ||= INITIAL_ELO

                        const {host_result, joiner_result} = calculateNewElo(host_elo, joiner_elo, true)

                        temp_results = {
                            host_elo, host_result, joiner_elo, joiner_result
                        }

                        event.emit("update", JSON.stringify({
                            game_over: true,
                            final_update: true,
                            joiner_elo,
                            joiner_result,
                            time_taken,
                        }))

                        websocket.send(JSON.stringify({
                            game_over: true,
                            status: 200,
                            elo: host_elo,
                            result: host_result,
                            time_taken,
                        }))

                        websocket.close()
                        return
                    } else {
                        event.emit("update", JSON.stringify({
                            game_over: true,
                            level: tetris.level,
                            score: tetris.score,
                            lines: tetris.total_lines
                        }))
                    }

                    return
                }
            }
        }
    })

    websocket.on('close', () => {
        if (lobby_code !== undefined && on_going_versus_matches[lobby_code] !== undefined) {
            if (host) {
                on_going_versus_matches[lobby_code]?.joiner_event?.emit("update", JSON.stringify({
                    stop_game: true
                }))

                delete on_going_versus_matches[lobby_code]
            } else {
                on_going_versus_matches[lobby_code].host_event.emit("update", JSON.stringify({
                    stop_game: true
                }))
            }
        }
    })
}

module.exports = {
    handleWebsocket
}
