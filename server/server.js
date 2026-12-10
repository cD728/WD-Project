const http = require('http')
const mongo = require('mongodb')

const HOST = process.env.HOST || "127.0.0.1"
const PORT = process.env.PORT || 3000

const server = http.createServer((request, response) => {
	response.writeHead(200, {'Content-Type': 'text/plain'})

	response.end('Hello, World!\n')
})

server.listen(PORT, HOST, () => {
	console.log(`Server started on ${HOST}:${PORT}`)
})
