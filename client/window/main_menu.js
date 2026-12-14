function main_menu_solo_button_click() {
    router.goToRoute("solo")
}

let quit_button = undefined

let solo_button = undefined
let versus_button = undefined
let rankings_button = undefined

let user_button = undefined
let setting_button = undefined

function main_menu_load() {
    quit_button = document.querySelector("button#quit")

    solo_button = document.querySelector("button#solo")
    versus_button = document.querySelector("button#versus")
    rankings_button = document.querySelector("button#rankings")

    user_button = document.querySelector("button#user")
    setting_button = document.querySelector("button#settings")

    solo_button.addEventListener("click", main_menu_solo_button_click)
}

function main_menu_unload() {
    solo_button.removeEventListener("click", main_menu_solo_button_click)
}
