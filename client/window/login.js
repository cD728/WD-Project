function login_load() {
    let form = document.querySelector("form")

    form.addEventListener("submit", async (event) => {
        event.preventDefault()

        let submitter = event.submitter
        let target_form = event.target

        let username = target_form.querySelector("input#username").value
        let password = target_form.querySelector("input#password").value
        let login_type = submitter.id


        const asd = await fetch("http://localhost:3000/api/" + login_type, {
            method: "POST",
            body: JSON.stringify({
                username,
                password
            })
        })

        console.log(asd)

        return false
    })
}
