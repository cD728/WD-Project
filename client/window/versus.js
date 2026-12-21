const VERSUS_SELECTOR = "div.versus"

let currentLobbyCode = "ABCD123"

function versusLoad() {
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
        // TODO: Create lobby request
        currentLobbyCode = "ABCD123"

        page.showPage("lobby")
    }

    join_button.onclick = () => {
        const lobby_code = document.querySelector(
            `${VERSUS_SELECTOR} input#lobby-code`
        ).value.trim()

        if (lobby_code.length === 0) {
            console.error("Please insert a lobby code")
            return
        }

        console.log("Join lobby:", lobby_code)
        // TODO: Join lobby request
    }
}