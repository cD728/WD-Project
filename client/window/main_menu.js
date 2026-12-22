const MAIN_MENU_SELECTOR = "div.main-menu"

async function mainMenuLoad() {
    response_json = await electron.fetch("/api/me", {
        method: "GET",
        headers: {
            Authorization: localStorage.getItem("user_token")
        }
    })

    if (response_json === undefined) {
        // TODO: maybe show pop up of this error
        console.error("Unknown error occured")

        return
    }

    if (response_json.status_code === 401) {
        // TODO: maybe show pop up of this error
        console.error(response_json.message)

        page.showPage("login")

        return
    }

    if (response_json.status_code === 200) {
        user_button.textContent = response_json.username
        localStorage.setItem("username", response_json.username)
        localStorage.setItem("settings", JSON.stringify(response_json.settings))
    } else {
        // TODO: maybe show pop up of this error
        console.error(response_json.message)
    }
}

async function main() {
    let quit_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#quit`)

    let solo_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#solo`)
    let versus_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#versus`)
    let rankings_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#rankings`)

    user_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#user`)
    let setting_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#settings`)


    solo_button.addEventListener("click", () => {
        page.showPage("solo")
    })

    versus_button.addEventListener("click", () => {
        page.showPage("versus")
    })

    rankings_button.addEventListener("click", () => {
        page.showPage("rankings")
    })

    user_button.addEventListener("click", () => {
        page.showPage("account")
    })

    setting_button.addEventListener("click", () => {
        page.showPage("settings")
    })

    quit_button.addEventListener("click", () => {
        window.electron.closeApp()
    })
}

document.addEventListener("DOMContentLoaded", main)