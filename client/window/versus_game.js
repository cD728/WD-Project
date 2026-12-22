let versus_tetris = undefined
let versus_opponent_tetris = undefined

function versusGameLoad() {
    console.log(versus_seed, versus_opponent)

    document.querySelector("div.versus-game div.opponent-game h2").textContent = versus_opponent
    versus_opponent_tetris = new Board(document.querySelector("div.versus-game div.opponent-game div.opponent-playfield"))
    versus_opponent_tetris.drawTable()

    versus_tetris = new Tetris(document.querySelector("div.versus-game div.playfield"), "div.versus-game", versus_seed, versus_websocket)

    versus_websocket.addEventListener("message", (event) => {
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

            alert("popup")

            page.showPage('main_menu')
            return
        } else if (message_json.stop_game) {
            versus_tetris.endGame()
            versus_tetris = undefined
            console.log("game stoped")

            alert(1)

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
    versus_websocket.close()
    versus_tetris = undefined
}
