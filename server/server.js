const http = require('node:http')
const { MongoClient } = require('mongodb')
const { handleApiRoute } = require('./src/api.js')

const HOST = process.env.HOST || "127.0.0.1"
const PORT = process.env.PORT || 3000
const DATABASE = process.env.DB || "WDTetris"

const client = new MongoClient('mongodb://localhost:27017')
const db = client.db(DATABASE)

function httpMain(request, response) {
    try {
        const url = new URL(request.url, "http://" + request.headers.host)
        const path = url.pathname.endsWith("/") ? url.pathname : url.pathname + "/"

        handleApiRoute(request, response, path, db)
    } catch (error) {
        console.error(error)

        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    "message": "An unexpected error ocurred",
                    "status_code": 500
        }))
    }
}

const server = http.createServer(httpMain)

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
