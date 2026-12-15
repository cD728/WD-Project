const LOGIN_SELECTOR = "div.login"

function write_login_log(container, message, type) {
    container.textContent = message
    container.className = type
}

function main() {
    let login_form = document.querySelector("div.login form")
    let login_error = document.querySelector("div.login div#login_log")

    login_form.addEventListener("submit", async (event) => {
        event.preventDefault()

        let submitter = event.submitter
        let target_form = event.target

        let username = target_form.querySelector("input#username").value
        let password = target_form.querySelector("input#password").value
        let login_type = submitter.id


        let response_json = undefined

        response_json = await electron.fetch("/api/" + login_type, {
            method: "POST",
            body: JSON.stringify({
                username,
                password
            })
        })

        if (response_json === undefined) {
            write_login_log(login_error, "Couldn't communicate with WDTetris server", "error")

            return false
        }

        if (login_type === "login") {
            if (response_json.status_code === 200) {
                localStorage.setItem("user_token", response_json.user_token)
                page.showPage("main_menu")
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

document.addEventListener("DOMContentLoaded", main)
