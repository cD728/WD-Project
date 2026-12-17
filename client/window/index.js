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
            throw new TypeError("Page already exists")
        }

        this.#container.querySelector(selector).classList.add("hidden")

        this.#pages[name] = {
            selector,
            onload,
            onunload
        }
    }

    async showPage(name) {
        if (!(name in this.#pages)) {
            throw new TypeError("Page doesn't exist")
        }

        if (this.#current_page !== undefined) {
            this.#container.querySelector(this.#pages[this.#current_page].selector).classList.add("hidden")

            if (this.#pages[this.#current_page].onunload !== undefined) {
                this.#current_page && this.#pages[this.#current_page].onunload()
            }
        }

        this.#current_page = name

        const route = this.#pages[name]

        this.#container.querySelector(this.#pages[this.#current_page].selector).classList.remove("hidden")

        if (route.onload !== undefined) {
            route.onload()
        }
    }
}

let page = undefined

document.addEventListener('DOMContentLoaded', async () => {
    page = new Page("body")
    page.addPage("login", "div.login")
    page.addPage("main_menu", "div.main-menu", main_menu_load)
    page.addPage("rankings", "div.rankings")
    page.addPage("settings", "div.settings", settings_load, settings_unload)
    //page.addPage("solo", "div.solo", solo_load, solo_unload)

    page.addPage("tetris", "div.tetris", tetris_load, tetris_unload)

    if (localStorage.getItem("user_token") !== null) {
        page.showPage("main_menu")
    } else {
        page.showPage("login")
    }
})
