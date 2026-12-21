
const LOBBY_SELECTOR = "div.lobby"

function lobbyLoad() {
    const back_button = document.querySelector(
        `${LOBBY_SELECTOR} button#go-back`
    )

    const copy_button = document.querySelector(
        `${LOBBY_SELECTOR} button#copy-code`
    )

    const code_element = document.querySelector(
        `${LOBBY_SELECTOR} #code`
    )

    code_element.textContent = currentLobbyCode

    back_button.onclick = () => {
        page.showPage("versus")
    }

    copy_button.onclick = async () => {
        try {
            await navigator.clipboard.writeText(currentLobbyCode)
            console.log("Lobby code copied!")
        } catch (error) {
            console.error("Failed to copy lobby code:", error)
        }
    }
}