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

function showPopup(title, content) {
    const dialog = document.querySelector("dialog#dialog")
    const close = dialog.querySelector("button")
    dialog.querySelector("h2").textContent = title

    if (content !== undefined) {
        dialog.querySelector("p").textContent = content
    }

    dialog.showModal()

    return new Promise((resolve, reject) => {
        dialog.oncancel = () => {
            dialog.querySelector("h2").textContent = ""
            dialog.querySelector("p").textContent = ""
            resolve()
        }

        close.onclick = () => {
            dialog.close()
            dialog.querySelector("h2").textContent = ""
            dialog.querySelector("p").textContent = ""
            resolve()
        }
    })
}

async function refreshToken() {
    if (["login", "solo", "versus-game"].some(value => value === page.currentPage)) return

    if (Date.now() >= refresh_token_timer) {
        response_json = await electron.fetch("/api/refresh", {
            headers: {
                Authorization: localStorage.getItem("user_token")
            }
        })

        if (response_json === undefined) {
            await showPopup("Unknown error occured")

            return
        }

        if (response_json.status_code === 401) {
            await showPopup(response_json.message)

            page.showPage("login")

            return
        }

        localStorage.setItem("user_token", response_json.refresh_token)
        refresh_token_timer = Date.now() + REFRESH_TOKEN_DELTA
    }
}

const CUBE_BACKGROUND_CONFIG = {
    columns: 16,
    rows: 9,

    minDuration: 4,
    maxDuration: 9,

    minDepth: 0,
    maxDepth: 150,

    minOpacity: 0.75,
    maxOpacity: 1
}

function randomBetween(min, max) {
    return Math.random() * (max - min) + min
}

function createBackgroundCube() {
    const cube = document.createElement("div")
    cube.className = "background-cube"

    const duration = randomBetween(
        CUBE_BACKGROUND_CONFIG.minDuration,
        CUBE_BACKGROUND_CONFIG.maxDuration
    )

    cube.style.setProperty("--animation-duration", `${duration}s`)
    cube.style.setProperty("--animation-delay", `${-randomBetween(0, duration)}s`)
    cube.style.setProperty("--start-depth", `${randomBetween(CUBE_BACKGROUND_CONFIG.minDepth, CUBE_BACKGROUND_CONFIG.maxDepth)}px`)
    cube.style.setProperty("--end-depth", `${randomBetween(CUBE_BACKGROUND_CONFIG.minDepth, CUBE_BACKGROUND_CONFIG.maxDepth)}px`)
    cube.style.setProperty("--cube-opacity", randomBetween(CUBE_BACKGROUND_CONFIG.minOpacity, CUBE_BACKGROUND_CONFIG.maxOpacity))
    cube.style.setProperty("--cube-rotate-x", `${randomBetween(-5, 5)}deg`)
    cube.style.setProperty("--cube-rotate-y", `${randomBetween(-5, 5)}deg`)

    cube.innerHTML = `
        <span class="background-cube-face front"></span>
        <span class="background-cube-face back"></span>
        <span class="background-cube-face right"></span>
        <span class="background-cube-face left"></span>
        <span class="background-cube-face top"></span>
        <span class="background-cube-face bottom"></span>
    `

    return cube
}

function generateCubeBackground() {
    const grid = document.querySelector("#cube-background-grid")

    if (!grid) return

    grid.style.setProperty("--columns", CUBE_BACKGROUND_CONFIG.columns)
    grid.style.setProperty("--rows", CUBE_BACKGROUND_CONFIG.rows)

    const fragment = document.createDocumentFragment()
    const totalCubes = CUBE_BACKGROUND_CONFIG.columns * CUBE_BACKGROUND_CONFIG.rows

    for (let i = 0; i < totalCubes; i++) {
        fragment.appendChild(createBackgroundCube())
    }

    grid.replaceChildren(fragment)
}

document.addEventListener('DOMContentLoaded', async () => {
    generateCubeBackground()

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
