const RANKINGS_SELECTOR = "div.rankings"

let solo_rankings_table = undefined
let versus_rankings_table = undefined

async function rankingsLoad() {
    const response_json = await electron.fetch("/api/rankings", {
        headers: {
            Authorization: localStorage.getItem("user_token")
        }
    })

    if (response_json === undefined) {
        // TODO: maybe pop up
        console.error("Unknown error occured")

        return
    }

    if (response_json.status_code === 401) {
        console.error(response_json.message)

        page.showPage("login")

        return
    }

    for (const rank of response_json.solo_rankings) {
        let row = solo_rankings_table.insertRow()
        let cell0 = row.insertCell()
        let cell1 = row.insertCell()

        cell0.textContent = rank.username
        cell1.textContent = rank.solo

        if (rank.username === localStorage.getItem("username")) {
            row.classList.add("row-selected")
        }
    }

    for (const rank of response_json.versus_rankings) {
        let row = versus_rankings_table.insertRow()
        let cell0 = row.insertCell()
        let cell1 = row.insertCell()

        cell0.textContent = rank.username
        cell1.textContent = rank.versus

        if (rank.username === localStorage.getItem("username")) {
            row.classList.add("row-selected")
        }
    }
}

function rankingsUnload() {
    while (solo_rankings_table.firstChild !== null) {
        solo_rankings_table.deleteRow(-1)
    }

    while (versus_rankings_table.firstChild !== null) {
        versus_rankings_table.deleteRow(-1)
    }
}

function main() {
    let go_back_button = document.querySelector(`${RANKINGS_SELECTOR} button#go-back`)

    solo_rankings_table = document.querySelector(`${RANKINGS_SELECTOR} table.solo tbody`)
    versus_rankings_table = document.querySelector(`${RANKINGS_SELECTOR} table.versus tbody`)

    go_back_button.addEventListener("click", () => {
        page.showPage("main_menu")
    })
}

document.addEventListener("DOMContentLoaded", main)
