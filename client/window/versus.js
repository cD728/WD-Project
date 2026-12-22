const VERSUS_SELECTOR = "div.versus"

let versus_websocket = undefined
let hostname = undefined
let versus_seed = undefined
let versus_seed_holes = undefined
let versus_opponent = undefined

function versusWebsocketMessage(event) {
    const message_json = JSON.parse(event.data)

    if (message_json.seed !== undefined) {
        versus_seed = message_json.seed
        versus_opponent = message_json.opponent
        versus_seed_holes = message_json.seed_holes

        page.showPage("versus_game")
    } else {
        console.log(message_json)
    }
}

async function versusLoad() {
    document.querySelector(`${VERSUS_SELECTOR} input#lobby-code`).value = ""
    hostname = await electron.getServer()

    const back_button = document.querySelector(
        `${VERSUS_SELECTOR} button#go-back`
    )

    const create_button = document.querySelector(
        `${VERSUS_SELECTOR} button#create-lobby`
    )

    const join_button = document.querySelector(
        `${VERSUS_SELECTOR} button#join-lobby`
    )

    back_button.onclick = () => {
        page.showPage("main_menu")
    }

    create_button.onclick = () => {
        console.log("Create lobby")

        page.showPage("lobby")
    }

    join_button.onclick = async () => {
        const lobby_code = document.querySelector(
            `${VERSUS_SELECTOR} input#lobby-code`
        ).value.trim()

        if (lobby_code.length !== 8) {
            await showPopup("Invalid lobby code")
            document.querySelector(`${VERSUS_SELECTOR} input#lobby-code`).value = ""
            return
        }

        versus_websocket = new WebSocket(`ws://${hostname}/?token=${localStorage.getItem('user_token')}`)

        versus_websocket.addEventListener("open", () => {
            versus_websocket.send(JSON.stringify({
                game: "versus",
                lobby_code
            }))
        })

        versus_websocket.addEventListener("message", versusWebsocketMessage)

        versus_websocket.addEventListener("close", () => {
            versus_websocket = undefined
        })
    }
}

function versusUnload() {
    versus_websocket?.removeEventListener("message", versusWebsocketMessage)
}
