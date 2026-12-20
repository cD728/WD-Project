const { ObjectId } = require('mongodb')
const { hashPassword, verifyPassword, createUserToken, verifyUserToken } = require('./crypto.js')

const DEFAULT_USER_SETTINGS = {
    volume: 50.0,
    fullscreen: false,
    theme: "dark"
}

async function handlePostLogin({ response, post_data, db }) {
    const {username, password} = post_data

    const users_collection = db.collection("users")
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

async function handlePostRegister({ response, post_data, db }) {
    const {username, password} = post_data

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

    const users_collection = db.collection("users")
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

    const result = await users_collection.insertOne({
        username,
        password: hashPassword(password),
        settings: DEFAULT_USER_SETTINGS
    })

    const rankings_collection = db.collection("rankings")
    await rankings_collection.insertOne({
        user_id: result.insertedId
    })

    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                message: "User registered successfuly",
                status_code: 200
    }))
}

async function handleGetMe({ response, token_data, db }) {
    const users_collection = db.collection("users")
    const result = await users_collection.findOne({
        _id: new ObjectId(token_data.user_id)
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

async function handleGetMeStats({ response, token_data, db }) {
    const user_id = new ObjectId(token_data.user_id)

    const solo_rankings_collection = db.collection("solo_matches")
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

    const versus_rankings_collection = db.collection("versus_matches")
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

function handleGetRefresh({ response, token_data }) {
    response.writeHead(200, {'Content-Type': 'application/json'})
            .end(JSON.stringify({
                status_code: 200,
                refresh_token: createUserToken(token_data.user_id, token_data.token_expiration_date)
    }))
}

async function handlePostMeSettings({ response, post_data, token_data, db }) {
    const {volume, fullscreen, theme} = post_data

    const users_collection = db.collection("users")
    const result = await users_collection.updateOne({
        _id: new ObjectId(token_data.user_id)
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

async function handleGetRankings({ response, db }) {
    const rankings_collection = db.collection("rankings")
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

const api_routes = {
    "/api/login/": {
        method: "POST",
        handler: handlePostLogin,
    },
    "/api/register/": {
        method: "POST",
        handler: handlePostRegister,
    },
    "/api/me/": {
        authenticate: true,
        method: "GET",
        handler: handleGetMe,
    },
    "/api/me/stats/": {
        authenticate: true,
        method: "GET",
        handler: handleGetMeStats,
    },
    "/api/refresh/": {
        authenticate: true,
        method: "GET",
        handler: handleGetRefresh,
    },
    "/api/me/settings/": {
        authenticate: true,
        method: "POST",
        handler: handlePostMeSettings,
    },
    "/api/rankings/": {
        authenticate: true,
        method: "GET",
        handler: handleGetRankings,
    },
}

function handleAuthentication(request) {
    const user_token = request.headers.authorization

    return verifyUserToken(user_token)
}

function handleHttpPost(request) {
    return new Promise((resolve, reject) => {
        let post_data = ''

        request.on('data', (chunk) => {
            post_data += chunk
        })

        request.on('end', () => {
            try {
                const post_json = JSON.parse(post_data)
                resolve(post_json)
            } catch (error) {
                reject(error)
            }
        })
        request.on('error', reject)
    })
}

async function handleApiRoute(request, response, path, db) {
    const route = api_routes[path]

    if (route === undefined) {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    "message": "Endpoint doesn't exist",
                    "status_code": 404
        }))

        return
    }

    if (route.method !== request.method) {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    "message": "Method not supported for this endpoint",
                    "status_code": 405
        }))

        return
    }

    const {token_data, err} = route.authenticate ? handleAuthentication(request) : {}

    if (err !== undefined) {
        response.writeHead(200, {'Content-Type': 'application/json'})
                .end(JSON.stringify({
                    "message": err,
                    "status_code": 401
        }))

        return
    }

    const post_data = route.method === "POST" ? await handleHttpPost(request) : undefined

    route.handler({ request, response, post_data, token_data, db })
}

module.exports = {
    handleApiRoute
}
