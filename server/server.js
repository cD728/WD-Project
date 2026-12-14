const { error } = require('console')
const http = require('http')
const mongodb = require('mongodb')
const client = new mongodb.MongoClient('mongodb://localhost:27017')

const HOST = process.env.HOST || "127.0.0.1"
const PORT = process.env.PORT || 3000
const DATABASE = process.env.DB || "WDTetris"

function handle_login(request, response, url, method, data) {
    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                message: "aaaaaaa",
    }))
}

function handle_register(request, response, url, method, data) {
    console.log(data)

    //console.log(client.db(DATABASE).collection("users"))

    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                message: "123",
    }))
}

const router = {
    "/api/login/": {
        "method": "POST",
        "function": handle_login,
    },
    "/api/register/": {
        "method": "POST",
        "function": handle_register,
    }
}

const server = http.createServer((request, response) => {
    const url = new URL(request.url, "http://" + request.headers.host)
    const path = url.pathname.endsWith("/") ? url.pathname : url.pathname + "/"

    const get_route = router[path]

    if (get_route !== undefined) {
        if (get_route.method === undefined || get_route.method === request.method) {
            if (request.method === "POST") {
                let body = ''

                request.on('data', function(data) {
                    body += data
                })

                request.on('end', function() {
                    let body_parsed = undefined

                    try {
                        body_parsed = JSON.parse(body)
                    } catch (error) {
                        if (error instanceof SyntaxError) {
                            response.writeHead(200, {'Content-Type': 'application/json'})
                                    .end(JSON.stringify({
                                        "message": "Invalid JSON body",
                                        "status_code": 400
                            }))
                        } else {
                            throw error
                        }
                    }

                    if (body_parsed !== undefined) {
                        get_route.function(request, response, url, request.method, body_parsed)
                    }
                })
            } else {
                get_route.function(request, response, url, request.method)
            }
        } else {
            response.writeHead(200, {'Content-Type': 'application/json'})
                    .end(JSON.stringify({
                        "message": "Method not supported for this endpoint",
                        "status_code": 405
            }))
        }
    } else {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    "message": "Endpoint doesn't exist",
                    "status_code": 404
        }))
    }
})

async function main() {
    process.on('SIGINT', async () => {
        await client.close()
        process.exit()
    })

    await client.connect()

    server.listen(PORT, HOST, () => {
        console.log(`Server started on ${HOST}:${PORT}`)
    })
}

main()
