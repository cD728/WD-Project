class Page {
    #pages = {}
    #current_page = undefined
    #container = undefined

    constructor(container_selector) {
        if (container_selector === undefined) {
            throw new TypeError("Document and/or container_id undefined")
        }

        this.#container = document.querySelector(container_selector)
    }

    addPage(name, selector, onload, onunload) {
        if (name in this.#pages) {
            throw new TypeError("Route already exists")
        }

        this.#container.querySelector(selector).style.display = "none"

        this.#pages[name] = {
            selector,
            onload,
            onunload
        }
    }

    async showPage(name) {
        if (!(name in this.#pages)) {
            throw new TypeError("Route doesn't exist")
        }

        if (this.#current_page !== undefined) {
            this.#container.querySelector(this.#pages[this.#current_page].selector).style.display = "none"

            if (this.#pages[this.#current_page].onunload !== undefined) {
                this.#current_page && this.#pages[this.#current_page].onunload()
            }
        }

        this.#current_page = name

        const route = this.#pages[name]

        this.#container.querySelector(this.#pages[this.#current_page].selector).style.display = "block"

        if (route.onload !== undefined) {
            route.onload()
        }
    }
}

let page = undefined

document.addEventListener('DOMContentLoaded', async () => {
    page = new Page("body")
    page.addPage("login", "div.login")
    page.addPage("main_menu", "div.main_menu", main_menu_load)
    page.addPage("settings", "div.settings", settings_load, settings_unload)
    page.addPage("solo", "div.solo", solo_load, solo_unload)

    page.addPage("tetris", "div.tetris", tetris_load, tetris_unload)

    if (localStorage.getItem("user_token") !== null) {
        page.showPage("main_menu")
    } else {
        page.showPage("login")
    }
})
