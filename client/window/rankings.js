const RANKINGS_SELECTOR = "div.rankings"

function main() {
    let go_back_button = document.querySelector(`${RANKINGS_SELECTOR} button#go-back`)

    go_back_button.addEventListener("click", () => {
        page.showPage("main_menu")
    })
}

document.addEventListener("DOMContentLoaded", main)
