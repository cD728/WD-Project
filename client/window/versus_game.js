let versus_tetris = undefined
let versus_opponent_tetris = undefined

function versusGameLoad() {
    console.log(versus_seed, versus_opponent)

    document.querySelector("div.versus-game div.opponent-game h2").textContent = versus_opponent
    versus_opponent_tetris = new Board(document.querySelector("div.versus-game div.opponent-game div.opponent-playfield"))
    versus_opponent_tetris.drawTable()

    document.querySelector("div.versus-game #go-back").addEventListener("click", () => {
        versus_tetris.endGame()
        versus_tetris = undefined
        versus_websocket.close()
        versus_websocket = undefined

        page.showPage("versus")
    })

    versus_tetris = new Tetris(document.querySelector("div.versus-game div.playfield"), "div.versus-game", versus_seed, versus_seed_holes, versus_websocket)

    versus_websocket.addEventListener("message", async (event) => {
        let message_json = undefined
        try {
            message_json = JSON.parse(event.data)
        } catch (error) {
            console.error(error)

            socket.close()

            return
        }

        if (message_json.status !== 200) {
            console.error(message_json.message)

            return
        }

        if (message_json.game_over === true) {
            versus_tetris.endGame()

            console.log(message_json)

            const { elo, result, time_taken } = message_json

            const { match_result, result_string } = result < 0 ? { match_result: "Game Lost", result_string: "Loss" } : { match_result: "Game Won", result_string: "Won" }

            const minutes = Math.floor(time_taken / 60000)
            const seconds = Math.floor((time_taken % 60000) / 1000)
            const milliseconds = Math.floor(time_taken % 1000)
            const time_string = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(milliseconds).padStart(3, "0")}`

            await showPopup(match_result, `Elo: ${elo + result}\n${result_string}: ${result < 0 ? result : "+" + result.toString()}\nTime: ${time_string}`)

            page.showPage('main_menu')
            return
        } else if (message_json.stop_game) {
            versus_tetris.endGame()
            versus_tetris = undefined

            await showPopup("Match Stopped")

            page.showPage("versus")
            return
        } else if (message_json.opponent_board !== undefined) {
            versus_opponent_tetris.deserializeBoard(message_json.opponent_board)
            versus_opponent_tetris.drawTable()
            return
        } else if (message_json.send_garbage_lines === true) {
            versus_tetris.garbageLine(message_json.lines)
        }

        console.log(message_json)
    })
}

function versusGameUnload() {
    versus_websocket?.close()
    versus_tetris = undefined
}
