const LOBBY_SELECTOR = "div.lobby"

let code_element = undefined
let lobby_code = undefined

function versusWebsocketMessage(event) {
    const message_json = JSON.parse(event.data)

    if (message_json.lobby_code !== undefined) {
        lobby_code = message_json.lobby_code
        code_element.textContent = lobby_code
    } else if (message_json.seed !== undefined) {
        versus_seed = message_json.seed
        versus_opponent = message_json.opponent
        versus_seed_holes = message_json.seed_holes

        page.showPage("versus_game")
    }
}

async function lobbyLoad() {
    const back_button = document.querySelector(
        `${LOBBY_SELECTOR} button#go-back`
    )

    const copy_button = document.querySelector(
        `${LOBBY_SELECTOR} button#copy-code`
    )

    code_element = document.querySelector(
        `${LOBBY_SELECTOR} #code`
    )

    back_button.onclick = () => {
        versus_websocket.close()
        page.showPage("versus")
    }

    versus_websocket = new WebSocket(`ws://${hostname}/?token=${localStorage.getItem('user_token')}`);

    versus_websocket.addEventListener("open", () => {
        versus_websocket.send(JSON.stringify({
            game: "versus",
            host: true
        }))
    })

    versus_websocket.addEventListener("message", versusWebsocketMessage)

    versus_websocket.addEventListener("close", () => {
    })

    copy_button.onclick = async () => {
        try {
            await navigator.clipboard.writeText(lobby_code)
            console.log("Lobby code copied!")
        } catch (error) {
            console.error("Failed to copy lobby code:", error)
        }
    }
}

function lobbyUnload() {
    versus_websocket.removeEventListener("message", versusWebsocketMessage)
}
