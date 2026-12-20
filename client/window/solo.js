let socket = undefined
let tetris = undefined

function soloLoad() {
    // Create WebSocket connection.
    socket = new WebSocket(`ws://localhost:3000/?token=${localStorage.getItem('user_token')}`);

    // Connection opened
    socket.addEventListener("open", (event) => {
        socket.send(JSON.stringify({
            game: "solo",
        }));
    });

    // Listen for messages
    socket.addEventListener("message", (event) => {
        let message_json = undefined
        try {
            message_json = JSON.parse(event.data)
        } catch (error) {
            console.error(error)

            socket.close()

            return
        }

        if (tetris === undefined) {
            tetris = new Tetris(document.querySelector(".playfield"), message_json.game_seed, socket)
        } else {
            if (message_json.status !== 200) {
                console.error(message_json.message)

                return
            }

            console.log(message_json)

            if (message_json.message === "Game over") {
                console.log(message_json)

                alert("popup")

                page.showPage('main_menu')
                return
            }
        }
    });

    socket.addEventListener("close", () => {
        tetris = undefined
    })
}

function soloUnload() {
    socket.close()
    tetris = undefined
}
