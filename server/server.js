const http = require('node:http')
const crypto = require('node:crypto')
const mongodb = require('mongodb')
const client = new mongodb.MongoClient('mongodb://localhost:27017')

const HOST = process.env.HOST || "127.0.0.1"
const PORT = process.env.PORT || 3000
const DATABASE = process.env.DB || "WDTetris"

const DEFAULT_USER_SETTINGS = {
    volume: 50.0,
    fullscreen: false,
    theme: "dark"
}

// https://stackoverflow.com/questions/79887822/argon2-hash-verify-using-nodecrypto-module-functions

const ARGON_ALGORITHM = 'argon2id'
const ARGON_VERSION = '19'
const ARGON_SALT_LENGTH = 16
const ARGON_SECRET = Buffer.from(process.env.ARGON_SECRET || 'argon_secret')
const ARGON_PARAMETERS = {
    parallelism: 4,
    memory: 65536,
    passes: 3,
    tagLength: 64,
}

function hashPassword(password) {
    const nonce = crypto.randomBytes(ARGON_SALT_LENGTH)
    const argon_parameters = structuredClone(ARGON_PARAMETERS)

    argon_parameters.message = Buffer.from(password)
    argon_parameters.nonce = nonce
    argon_parameters.secret = ARGON_SECRET

    const hash = crypto.argon2Sync(ARGON_ALGORITHM, argon_parameters)

    return [`$${ARGON_ALGORITHM}`, `v=${ARGON_VERSION}`, `m=${argon_parameters.memory},t=${argon_parameters.passes},p=${argon_parameters.parallelism}`, toB64NoPad(nonce), toB64NoPad(hash)].join('$')
}

function verifyPassword(password_hash_configuration, password) {
    const [_, argon_algorithm, __, argon_parameters, nonce_b64, hash_b64] = password_hash_configuration.split('$')

    const [argon_memory, argon_passes, argon_parallelism] = argon_parameters.split(',').map(item => parseInt(item.split('=')[1]))

    const nonce = Buffer.from(nonce_b64, 'base64')
    const hash = Buffer.from(hash_b64, 'base64')

    const password_hash = crypto.argon2Sync(argon_algorithm, {
            message: password,
            nonce: nonce,
            memory: argon_memory,
            passes: argon_passes,
            parallelism: argon_parallelism,
            tagLength: hash.length,
            secret: ARGON_SECRET
    })

    return crypto.timingSafeEqual(hash, password_hash)
}

function toB64NoPad(str) {
    return str.toString('base64').replace(/={1,2}$/, '');
}

const HMAC_SECRET = Buffer.from(process.env.HMAC_SECRET || 'hmac_secret')
const HMAC_ALGORITHM = 'SHA512'
const REFRESH_EXPIRATION_DELTA = 10 * 60 * 1000
const TOKEN_EXPIRATION_DELTA = 3 * 60 * 60 * 1000

function createUserToken(user_id, token_expiration) {
    const refresh_expiration_date = Date.now() + REFRESH_EXPIRATION_DELTA
    const token_expiration_date = token_expiration === undefined ? Date.now() + TOKEN_EXPIRATION_DELTA : token_expiration

    const token_data = {
        user_id,
        refresh_expiration_date,
        token_expiration_date
    }

    const token_encoded = Buffer.from(JSON.stringify(token_data)).toString('base64')
    const hmac = crypto.createHmac(HMAC_ALGORITHM, HMAC_SECRET)

    hmac.update(token_encoded)

    const token_signature = hmac.digest('base64')

    return token_encoded + "." + token_signature
}

function verifyUserToken(token) {
    const [token_encoded, token_signature] = token.split(".")

    if (token_signature === undefined) {
        return {
            err: "Invalid Token"
        }
    }

    const hmac = crypto.createHmac(HMAC_ALGORITHM, HMAC_SECRET)

    hmac.update(token_encoded)

    if (!crypto.timingSafeEqual(hmac.digest(), Buffer.from(token_signature, 'base64'))) {
        return {
            err: "Invalid Token"
        }
    }

    const token_data = JSON.parse(Buffer.from(token_encoded, 'base64').toString('utf8'))

    if (Date.now() >= token_data.token_expiration_date || Date.now() >= token_data.refresh_expiration_date) {
        return {
            err: "Token Expired"
        }
    }

    return {
        token_data
    }
}

async function handleLogin(_, response, _, _, data) {
    const {username, password} = data

    const users_collection = client.db(DATABASE).collection("users")
    const user_info = await users_collection.findOne({
        username
    }, {
        projection: {
            username: 1,
            password: 1,
        }
    })

    if (user_info === null) {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    message: "Username or Password are invalid",
                    status_code: 404
        }))

        return
    }

    if (!verifyPassword(user_info.password, password)) {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    message: "Username or Password are invalid",
                    status_code: 404
        }))

        return
    }

    const user_token = createUserToken(user_info._id)

    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                message: "Login Valid",
                user_token,
                status_code: 200
    }))
}

async function handleRegister(_, response, _, _, data) {
    const {username, password} = data

    if (username.length < 1) {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    message: "Username too short",
                    status_code: 400
        }))

        return
    }

    if (password.length < 8) {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    message: "Password too short",
                    status_code: 400
        }))

        return
    }

    const users_collection = client.db(DATABASE).collection("users")
    const check_if_username_exists = await users_collection.findOne({
        username
    }, {
        projection: {
            _id: 0,
            username: 1,
        }
    }) !== null

    if (check_if_username_exists) {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    message: "User registration failed",
                    status_code: 400
        }))

        return
    }

    await users_collection.insertOne({
        username,
        password: hashPassword(password),
        settings: DEFAULT_USER_SETTINGS
    })

    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                message: "User registered successfuly",
                status_code: 200
    }))
}

async function handleMe(request, response, _, _, _) {
    const user_token = request.headers.authorization

    const {err, token_data} = verifyUserToken(user_token)

    if (err !== undefined) {
        response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                message: err,
                status_code: 401
        }))

        return
    }

    const users_collection = client.db(DATABASE).collection("users")
    const result = await users_collection.findOne({
        _id: new mongodb.ObjectId(token_data.user_id)
    }, {
        projection: {
            password: 0,
        }
    })

    if (result === null) {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    message: "User doesn't exist",
                    status_code: 401
        }))

        return
    }

    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                status_code: 200,
                ...result
    }))
}

async function handleMeStats(request, response, url, method, data) {
    const user_token = request.headers.authorization

    const {err, token_data} = verifyUserToken(user_token)

    if (err !== undefined) {
        response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                message: err,
                status_code: 401
        }))

        return
    }

    const user_id = new mongodb.ObjectId(token_data.user_id)

    const solo_rankings_collection = client.db(DATABASE).collection("solo_matches")
    const solo_matches = await solo_rankings_collection.find({
        player_id: user_id
    }, {
        sort: {
            date: -1
        },
        projection: {
            _id: 0,
            score: 1,
            level: 1,
            time: 1
        }
    }).toArray()

    const versus_rankings_collection = client.db(DATABASE).collection("versus_matches")
    const versus_matches = await versus_rankings_collection.aggregate([{
        $match: {
            $or: [{
                "player0.id": user_id
            },{
                "player1.id": user_id
            }]
        }
    }, {
        $sort: {
            date: -1
        }
    }, {
        $replaceRoot: {
            newRoot: {
                $mergeObjects: [{
                    $cond: {
                        if: {
                            $eq: [
                                "$player0.id",
                                user_id
                            ]
                        },
                        then: {
                            opponent_id: "$player1.id",
                            rating: "$player0.elo",
                            result: "$player0.result"
                        },
                        else: {
                            opponent_id: "$player0.id",
                            rating: "$player1.elo",
                            result: "$player1.result"
                        }
                    }
                },
                    "$$ROOT"
                ]
            }
        }
    }, {
        $lookup: {
            from: "users",
            localField: "opponent_id",
            foreignField: "_id",
            as: "user"
        }
    }, {
        $replaceRoot: {
            newRoot: {
                $mergeObjects: [{
                    opponent: {
                        $arrayElemAt: [
                            "$user.username",
                            0
                        ]
                    }
                },
                    "$$ROOT"
                ]
            }
        }
    }, {
        $project: {
            _id: 0,
            opponent: 1,
            rating: 1,
            result: 1
        }
    }]).toArray()

    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                status_code: 200,
                solo_matches,
                versus_matches
    }))
}

function handleRefresh(request, response, url, method, data) {
    const user_token = request.headers.authorization

    const {err, token_data} = verifyUserToken(user_token)

    if (err !== undefined) {
        response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                message: err,
                status_code: 401
        }))

        return
    }

    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                status_code: 200,
                refresh_token: createUserToken(token_data.user_id, token_data.token_expiration_date)
    }))
}

async function handleMeSettings(request, response, url, method, data) {
    const user_token = request.headers.authorization

    const {err, token_data} = verifyUserToken(user_token)

    if (err !== undefined) {
        response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                "message": err,
                "status_code": 401
        }))

        return
    }

    const {volume, fullscreen, theme} = data

    const users_collection = client.db(DATABASE).collection("users")
    const result = await users_collection.updateOne({
        _id: new mongodb.ObjectId(token_data.user_id)
    }, {
        $set: {
            settings: {
                volume,
                fullscreen,
                theme
            }
        }
    })

    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                status_code: 200,
    }))
}

async function handleRankings(request, response, url, method, data) {
    const user_token = request.headers.authorization

    const {err, token_data} = verifyUserToken(user_token)

    if (err !== undefined) {
        response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                "message": err,
                "status_code": 401
        }))

        return
    }

    const rankings_collection = client.db(DATABASE).collection("rankings")
    const solo_rankings = await rankings_collection.aggregate([{
        $match: {
            solo: {
                $exists: true
            }
        }
    }, {
        $sort: {
            solo: -1
        }
    }, {
        $limit: 5
    }, {
        $lookup: {
            from: "users",
            localField: "user_id",
            foreignField: "_id",
            as: "user"
        }
    }, {
        $replaceRoot: {
            newRoot: {
                $mergeObjects: [{
                    $arrayElemAt: ["$user", 0]
                },
                    "$$ROOT"
                ]
            }
        }
    }, {
        $project: {
            solo: 1,
            username: 1,
            _id: 0
        }
    }]).toArray()
    const versus_rankings = await rankings_collection.aggregate([{
        $match: {
            versus: {
                $exists: true
            }
        }
    }, {
        $sort: {
            versus: -1
        }
    }, {
        $limit: 5
    }, {
        $lookup: {
            from: "users",
            localField: "user_id",
            foreignField: "_id",
            as: "user"
        }
    }, {
        $replaceRoot: {
            newRoot: {
                $mergeObjects: [{
                    $arrayElemAt: ["$user", 0]
                },
                    "$$ROOT"
                ]
            }
        }
    }, {
        $project: {
            versus: 1,
            username: 1,
            _id: 0
        }
    }]).toArray()

    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                status_code: 200,
                solo_rankings,
                versus_rankings,
    }))
}

const router = {
    "/api/login/": {
        method: "POST",
        function: handleLogin,
    },
    "/api/register/": {
        method: "POST",
        function: handleRegister,
    },
    "/api/me/": {
        method: "GET",
        function: handleMe,
    },
    "/api/me/stats/": {
        method: "GET",
        function: handleMeStats,
    },
    "/api/refresh/": {
        method: "GET",
        function: handleRefresh,
    },
    "/api/me/settings/": {
        method: "POST",
        function: handleMeSettings,
    },
    "/api/rankings/": {
        method: "GET",
        function: handleRankings,
    },
}

const server = http.createServer((request, response) => {
    try {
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
                        try {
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
                        } catch (error) {
                            console.error(error)

                            response.writeHead(200, {'Content-Type': 'application/json'})
                                    .end(JSON.stringify({
                                        "message": "An unexpected error ocurred",
                                        "status_code": 500
                            }))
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
    } catch (error) {
        console.error(error)

        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    "message": "An unexpected error ocurred",
                    "status_code": 500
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
