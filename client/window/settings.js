const SETTINGS_SELECTOR = "div.settings"

let volume = undefined
let volume_form = undefined

let fullscreen = undefined
let fullscreen_form = undefined

let theme = undefined
let theme_form = undefined

let customColor = "#800080"
let color_picker = undefined

function applyTheme() {
    let color

    if (theme === "light") {
        color = "#ffffff"
    } else if (theme === "dark") {
        color = "#000000"
    } else {
        color = customColor
    }

    document.documentElement.style.setProperty("--background-color", color)
}

function updateColorPicker() {
    color_picker.hidden = theme !== "custom"
}

function main() {
    volume_form = document.querySelector(`${SETTINGS_SELECTOR} form.volume-setting`)
    fullscreen_form = document.querySelector(`${SETTINGS_SELECTOR} form.fullscreen-setting`)
    theme_form = document.querySelector(`${SETTINGS_SELECTOR} form.theme-setting`)
    color_picker = document.querySelector(`${SETTINGS_SELECTOR} #custom-color`)

    const savedSettings = JSON.parse(localStorage.getItem("settings") || "{}")

    theme = savedSettings.theme ?? "dark"
    customColor = localStorage.getItem("custom_theme_color") || "#800080"

    applyTheme()

    volume_form.onchange = (event) => {
        volume = event.target.value
        music.volume = volume / 100
    }

    fullscreen_form.onchange = async (event) => {
        fullscreen = event.target.value === "true"

        try {
            await electron.setFullscreen(fullscreen)
        } catch (error) {
            console.error("Could not change fullscreen mode:", error)
        }
    }

    theme_form.onchange = (event) => {
        if (event.target.name === "theme") {
            theme = event.target.value
            updateColorPicker()
            applyTheme()
        }
    }

    color_picker.oninput = () => {
        customColor = color_picker.value
        applyTheme()
    }

    document.querySelector(`${SETTINGS_SELECTOR} button#go-back`).onclick = () => page.showPage("main_menu")
}

document.addEventListener("DOMContentLoaded", main)

function settingsLoad() {
    const settings = JSON.parse(localStorage.getItem("settings") || "{}")

    volume = settings.volume ?? 50
    fullscreen = settings.fullscreen ?? false
    theme = settings.theme ?? "dark"

    customColor = localStorage.getItem("custom_theme_color") || "#800080"

    volume_form.querySelector("input[type=range]").value = volume

    for (const radio of fullscreen_form.elements) {
        radio.checked = (radio.value === "true") === fullscreen
    }

    for (const radio of theme_form.elements) {
        radio.checked = radio.value === theme
    }

    color_picker.value = customColor

    updateColorPicker()
    applyTheme()

    electron.setFullscreen(fullscreen).catch(console.error)
}

async function settingsUnload() {

    localStorage.setItem("custom_theme_color", customColor)

    const settings = JSON.stringify({
        volume,
        fullscreen,
        theme
    })

    const response_json = await electron.fetch("/api/me/settings", {
        method: "POST",
        headers: {
            Authorization: localStorage.getItem("user_token")
        },
        body: settings
    })
}
