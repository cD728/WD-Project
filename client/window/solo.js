let socket = undefined
let tetris = undefined

async function soloLoad() {
    const hostname = await electron.getServer()
    socket = new WebSocket(`ws://${hostname}/?token=${localStorage.getItem('user_token')}`)

    socket.addEventListener("open", (event) => {
        socket.send(JSON.stringify({
            game: "solo",
        }))
    })

    document.querySelector(".solo #go-back").addEventListener("click", () => {
        page.showPage("main_menu")
    })

    socket.addEventListener("message", async (event) => {
        let message_json = undefined
        try {
            message_json = JSON.parse(event.data)
        } catch (error) {
            console.error(error)

            socket.close()

            return
        }

        if (tetris === undefined) {
            tetris = new Tetris(document.querySelector("div.solo div.playfield"), "div.solo", message_json.game_seed, message_json.game_seed, socket)
        } else {
            if (message_json.status !== 200) {
                console.error(message_json.message)

                return
            }

            if (message_json.game_over === true) {
                const { level, score, time } = message_json

                const minutes = Math.floor(time / 60000)
                const seconds = Math.floor((time % 60000) / 1000)
                const milliseconds = Math.floor(time % 1000)
                const time_string = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${String(milliseconds).padStart(3, "0")}`

                showPopup("Game Over", `Level: ${level}\nScore: ${score}\nTime: ${time_string}`)

                page.showPage('main_menu')
                return
            }
        }
    })

    socket.addEventListener("close", () => {
        tetris?.endGame()
        tetris = undefined
    })
}

function soloUnload() {
    socket.close()
    tetris?.endGame()
    tetris = undefined
}
