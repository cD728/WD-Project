const SETTINGS_SELECTOR = "div.settings"

let volume = undefined
let volume_form = undefined

let fullscreen = undefined
let fullscreen_form = undefined

let theme = undefined
let theme_form = undefined

function main() {
    volume_form = document.querySelector(`${SETTINGS_SELECTOR} form.volume-setting`)
    fullscreen_form = document.querySelector(`${SETTINGS_SELECTOR} form.fullscreen-setting`)
    theme_form = document.querySelector(`${SETTINGS_SELECTOR} form.theme-setting`)

    volume_form.onchange = (event) => {
        volume = event.target.value
    }

    fullscreen_form.onchange = (event) => {
        fullscreen = event.target.value === 'true' ? true : false
    }

    theme_form.onchange = (event) => {
        theme = event.target.value
    }

    document.querySelector(`${SETTINGS_SELECTOR} button#go-back`).onclick = () => page.showPage("main_menu")
}

document.addEventListener("DOMContentLoaded", main)

function settings_load() {
    ({volume, fullscreen, theme} = JSON.parse(localStorage.getItem("settings")))

    volume_form.querySelector("input[type=range]").value = volume

    for (radio of Array.from(fullscreen_form.elements)) {
        if (radio.value === 'true' ? true : false  === fullscreen) {
            radio.checked = true
        } else {
            radio.checked = false
        }
    }

    for (radio of Array.from(theme_form.elements)) {
        if (radio.value === theme) {
            radio.checked = true
        } else {
            radio.checked = false
        }
    }
}

async function settings_unload() {
    const settings = JSON.stringify({volume, fullscreen, theme})

    response_json = await electron.fetch("/api/me/settings", {
        method: "POST",
        headers: {
            Authorization: localStorage.getItem("user_token")
        },
        body: settings
    })

    localStorage.setItem("user_token", response_json.refresh_token)
}
