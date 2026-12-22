const { MongoClient, ObjectId } = require('mongodb')

const database = process.env.DB || "WDTetris"

const password = "$argon2id$v=19$m=65536,t=3,p=4$qgSTxKyfjtjm/CjrPfkFSg$nLtB3SY7vdfqppg/fBqw/dsywoywPcx8bvXgs1esxweRYnPV1kJL07pn7kWJNUjHk1fSrFzVfc+54+TYN4jPaA"

const settings = {
    volume: 10,
    fullscreen: false,
    theme: 'dark'
}

async function main() {
    const client = new MongoClient("mongodb://localhost:27017")
    await client.connect()

    const db = client.db(database)

    db.dropDatabase()

    const users_collections = db.collection("users")
    const rankings_collections = db.collection("rankings")
    const solo_matches_collections = db.collection("solo_matches")
    const versus_matches_collections = db.collection("versus_matches")

    let users = []

    for (let i = 0; i < 6; i++) {
        const username = "username" + (i + 1).toString()

        const result = await users_collections.insertOne({
            username,
            password,
            settings
        })

        users.push(new ObjectId(result.insertedId))
    }

    let solo_rankings = [3500, 7500, 6300, 9999, 99999, 1]
    let versus_rankings = [100, 300, 150, 250, 200, 50]

    for (let i = 0; i < 6; i++) {
        await rankings_collections.insertOne({
            user_id: users[i],
            solo: solo_rankings[i],
            versus: versus_rankings[i]
        })
    }

    for (let i = 0; i < 6; i++) {
        await solo_matches_collections.insertOne({
            player_id: users[i],
            lines: 1,
            level: 1,
            score: solo_rankings[i],
            time: 1701,
            date: new Date()
        })
    }

    const versus_matches = [{
        time: 1700,
        player0: {
            id: users[0],
            elo: 90,
            result: -1,
            level: 1,
            lines: 1,
            score: 0,
        },
        player1: {
            id: users[1],
            elo: 280,
            result: +20,
            level: 1,
            lines: 1,
            score: 0,
        },
    }, {
        time: 1700,
        player0: {
            id: users[1],
            elo: 200,
            result: -100,
            level: 1,
            lines: 1,
            score: 0,
        },
        player1: {
            id: users[0],
            elo: 1,
            result: +22,
            level: 1,
            lines: 1,
            score: 0,
        },
    }, {
        time: 1700,
        player0: {
            id: users[2],
            elo: 90,
            result: -1,
            level: 1,
            lines: 1,
            score: 0,
        },
        player1: {
            id: users[3],
            elo: 280,
            result: +20,
            level: 1,
            lines: 1,
            score: 0,
        },
    }, {
        time: 1700,
        player0: {
            id: users[3],
            elo: 90,
            result: -1,
            level: 1,
            lines: 1,
            score: 0,
        },
        player1: {
            id: users[2],
            elo: 280,
            result: +20,
            level: 1,
            lines: 1,
            score: 0,
        },
    }, {
        time: 1700,
        player0: {
            id: users[4],
            elo: 90,
            result: -1,
            level: 1,
            lines: 1,
            score: 0,
        },
        player1: {
            id: users[5],
            elo: 280,
            result: +20,
            level: 1,
            lines: 1,
            score: 0,
        },
    }, {
        time: 1700,
        player0: {
            id: users[5],
            elo: 90,
            result: -1,
            level: 1,
            lines: 1,
            score: 0,
        },
        player1: {
            id: users[4],
            elo: 280,
            result: +20,
            level: 1,
            lines: 1,
            score: 0,
        },
    }]

    for (const obj of versus_matches) {
        await versus_matches_collections.insertOne(obj)
    }

    await client.close()
}

main()
