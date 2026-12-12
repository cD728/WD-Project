document.addEventListener('DOMContentLoaded', async () => {
    let router = new Router("#app")
    router.addRoute("login", "login.html")
    router.addRoute("main_menu", "main_menu.html")
    router.addRoute("solo", "solo.html", solo_load, solo_unload)

    router.goToRoute("solo")
})
