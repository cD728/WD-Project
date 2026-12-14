let router = undefined

document.addEventListener('DOMContentLoaded', async () => {
    router = new Router("#app")
    router.addRoute("login", "login.html", login_load)
    router.addRoute("main_menu", "main_menu.html", main_menu_load, main_menu_unload)
    router.addRoute("solo", "solo.html", solo_load, solo_unload)

    router.goToRoute("login")
})
