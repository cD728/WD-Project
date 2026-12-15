const MAIN_MENU_SELECTOR = "div.main_menu"

let username = undefined
let user_token = undefined

function main_menu_solo_button_click() {
    page.showPage("solo")
}

async function main_menu_load() {
    response_json = await electron.fetch("/api/me", {
        method: "GET",
        headers: {
            Authorization: localStorage.getItem("user_token")
        }
    })

    if (response_json === undefined) {
        // TODO: maybe show pop up of this error
        console.error("Unkwown error occured")

        page.showPage("login")

        return
    }

    if (response_json.status_code === 401) {
        // TODO: maybe show pop up of this error
        console.error(response_json.message)

        page.showPage("login")

        return
    }

    if (response_json.status_code === 200) {
        username = response_json.username
        localStorage.setItem("settings", JSON.stringify(response_json.settings))
        localStorage.setItem("user_token", response_json.refresh_token)
    } else {
        // TODO: maybe show pop up of this error
        console.error(response_json.message)
    }
}

function main() {
    let quit_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#quit`)

    let solo_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#solo`)
    let versus_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#versus`)
    let rankings_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#rankings`)

    let user_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#user`)
    let setting_button = document.querySelector(`${MAIN_MENU_SELECTOR} button#settings`)

    solo_button.addEventListener("click", main_menu_solo_button_click)
}

document.addEventListener("DOMContentLoaded", main)
