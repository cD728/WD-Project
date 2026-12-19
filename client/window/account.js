const ACCOUNT_SELECTOR = "div.account"

let status_list = undefined
let matches_table = undefined

function changeMatchesTable() {
    const [matches_header, matches] = show_matches.toLowerCase() === "versus" ? [VERSUS_MATCHES_HEADER, versus_matches] : [SOLO_MATCHES_HEADER, solo_matches]

    matches_container.querySelector("h2").textContent = show_matches + " Matches"
    const table_header_row = matches_container.querySelector("table thead").insertRow()

    for (const header of matches_header) {
        const cell = table_header_row.insertCell()
        cell.textContent = header
    }

    for (const match of matches) {
        const table_body_row = matches_container.querySelector("table tbody").insertRow()

        const cell0 = table_body_row.insertCell()
        const cell1 = table_body_row.insertCell()
        const cell2 = table_body_row.insertCell()

        cell0.textContent = match[matches_header[0].toLowerCase()]
        cell1.textContent = match[matches_header[1].toLowerCase()]
        cell2.textContent = match[matches_header[2].toLowerCase()]
    }
}

async function accountLoad() {
    document.querySelector(`${ACCOUNT_SELECTOR} button#user`).textContent = localStorage.getItem("username")

    const response_json = await electron.fetch("/api/me/stats", {
        headers: {
            Authorization: localStorage.getItem("user_token")
        }
    })

   if (response_json === undefined) {
        // TODO: maybe show pop up of this error
        console.error("Unknown error occured")

        return
    }

    if (response_json.status_code === 401) {
        // TODO: maybe show pop up of this error
        console.error(response_json.message)

        page.showPage("login")

        return
    }

    if (response_json.status_code !== 200) {
        console.error(response_json.message)

        return
    }

    const {solo_matches, versus_matches} = response_json

    const matches_played = versus_matches.length
    const current_elo = (versus_matches[0]?.rating + versus_matches[0]?.result) || 0
    const maximum_elo = versus_matches.reduce((accumulator, object) => object.rating > accumulator ? object.rating : accumulator, 0)
    const solo_record = solo_matches.reduce((accumulator, object) => object.score > accumulator ? object.score : accumulator, 0)

    const status_results = [
        ["Matches Played", matches_played],
        ["Current Elo", current_elo],
        ["Maximum Elo", maximum_elo],
        ["Solo Record", solo_record]
    ]

    for (const result of status_results) {
        const list_item = document.createElement("li")

        list_item.textContent = result.join(": ")
        status_list.appendChild(list_item)
    }

    for (const match of versus_matches) {
        const table_body_row = matches_table.insertRow()

        const cell0 = table_body_row.insertCell()
        const cell1 = table_body_row.insertCell()
        const cell2 = table_body_row.insertCell()

        cell0.textContent = match.opponent
        cell1.textContent = match.rating

        if (match.result < 0) {
            cell2.textContent = match.result
            cell2.classList.add("game-loss")
        } else {
            cell2.textContent = "+" + match.result
            cell2.classList.add("game-won")
        }
    }
}

function accountUnload() {
    while (status_list.firstChild !== null) {
        status_list.removeChild(status_list.lastChild)
    }

    while (matches_table.firstChild !== null) {
        matches_table.deleteRow(-1)
    }
}

function main() {
    let go_back_button = document.querySelector(`${ACCOUNT_SELECTOR} button#go-back`)

    status_list = document.querySelector(`${ACCOUNT_SELECTOR} div.status ul`)
    matches_table = document.querySelector(`${ACCOUNT_SELECTOR} div.matches table tbody`)

    go_back_button.addEventListener("click", () => {
        page.showPage("main_menu")
    })
}

document.addEventListener("DOMContentLoaded", main)
