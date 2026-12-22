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

    get currentPage() {
        return this.#current_page
    }
}

let page = undefined
const REFRESH_TOKEN_DELTA = 1 * 60 * 1000
let refresh_token_timer = undefined

async function refreshToken() {
    if (["login", "solo", "versus-game"].some(value => value === page.currentPage)) return

    if (Date.now() >= refresh_token_timer) {
        response_json = await electron.fetch("/api/refresh", {
            headers: {
                Authorization: localStorage.getItem("user_token")
            }
        })

        if (response_json === undefined) {
            console.error("Unknown error occured")

            return
        }

        if (response_json.status_code === 401) {
            // TODO: maybe show pop up of this error
            console.error(response_json.message)

            page.showPage("login")

            return
        }

        localStorage.setItem("user_token", response_json.refresh_token)
        refresh_token_timer = Date.now() + REFRESH_TOKEN_DELTA
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    page = new Page("body")
    page.addPage("login", "div.login")
    page.addPage("main_menu", "div.main-menu", mainMenuLoad)
    page.addPage("rankings", "div.rankings", rankingsLoad, rankingsUnload)
    page.addPage("account", "div.account", accountLoad, accountUnload)
    page.addPage("settings", "div.settings", settingsLoad, settingsUnload)
    page.addPage("solo", "div.solo", soloLoad, soloUnload)
    page.addPage("versus", "div.versus", versusLoad, versusUnload)
    page.addPage("lobby", "div.lobby", lobbyLoad, lobbyUnload)
    page.addPage("versus_game", "div.versus-game", versusGameLoad)

    if (localStorage.getItem("user_token") !== null) {
        page.showPage("main_menu")
    } else {
        page.showPage("login")
    }

    refresh_token_timer = Date.now() + REFRESH_TOKEN_DELTA
    document.addEventListener('mousedown', refreshToken)
    document.addEventListener('mousemove', refreshToken)
    document.addEventListener('touchstart', refreshToken)
    document.addEventListener('scroll', refreshToken)
    document.addEventListener('keydown', refreshToken)
})
