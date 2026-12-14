function write_login_log(container, message, type) {
    container.textContent = message
    container.className = type
}

function login_load() {
    let login_form = document.querySelector("form")
    let login_error = document.querySelector("div#login_log")

    login_form.addEventListener("submit", async (event) => {
        event.preventDefault()

        let submitter = event.submitter
        let target_form = event.target

        let username = target_form.querySelector("input#username").value
        let password = target_form.querySelector("input#password").value
        let login_type = submitter.id


        const response = await fetch("http://localhost:3000/api/" + login_type, {
            method: "POST",
            body: JSON.stringify({
                username,
                password
            })
        })

        if (!response.ok) {
            write_login_log(login_error, "Couldn't communicate with WDTetris server", "error")

            return false
        }

        const response_json = await response.json()

        if (login_type === "login") {
            if (response_json.status_code === 200) {
                localStorage.setItem("user_token", response_json.user_token)
                console.log(router)
                router.goToRoute("main_menu")
            } else {
                write_login_log(login_error, response_json.message, "error")
            }
        } else if (login_type === "register") {
            if (response_json.status_code === 200) {
                write_login_log(login_error, response_json.message, "success")
            } else {
                write_login_log(login_error, response_json.message, "error")
            }
        }

        return false
    })
}
