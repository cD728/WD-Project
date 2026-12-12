class Router {
    #routes = {}
    #current_route = undefined
    #container = undefined

    constructor(container_id) {
        if (container_id === undefined) {
            throw new TypeError("Document and/or container_id undefined")
        }

        this.#container = document.querySelector(container_id)

        window.addEventListener('hashchange', (event) => {
            this.goToRoute(event.newURL.split("#")[1])
        })
    }

    addRoute(name, path, onload, onunload) {
        if (name in this.#routes) {
            throw new TypeError("Route already exists")
        }

        this.#routes[name] = {
            path,
            onload,
            onunload
        }
    }

    async goToRoute(name) {
        if (!(name in this.#routes)) {
            throw new TypeError("Route doesn't exist")
        }

        if (this.#current_route !== undefined && this.#routes[this.#current_route].onunload !== undefined) {
            this.#current_route && this.#routes[this.#current_route].onunload()
        }

        this.#current_route = name

        const route = this.#routes[name]

        if (route.content === undefined) {
            const content = await fetch(route.path)
            route.content = await content.text()
            this.#routes[name].content = route.content
        }

        this.#container.innerHTML = route.content

        if (route.onload !== undefined) {
            route.onload()
        }
    }
}
