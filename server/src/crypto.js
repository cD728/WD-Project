const crypto = require('node:crypto')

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
    return str.toString('base64').replace(/={1,2}$/, '')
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

    const token_encoded = Buffer.from(JSON.stringify(token_data)).toString('base64url')
    const hmac = crypto.createHmac(HMAC_ALGORITHM, HMAC_SECRET)

    hmac.update(token_encoded)

    const token_signature = hmac.digest('base64url')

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

    if (!crypto.timingSafeEqual(hmac.digest(), Buffer.from(token_signature, 'base64url'))) {
        return {
            err: "Invalid Token"
        }
    }

    const token_data = JSON.parse(Buffer.from(token_encoded, 'base64url').toString('utf8'))

    //checking the time tokens

    //console.log(Date.now(), token_data.token_expiration_date, token_data.refresh_expiration_date)

    if (Date.now() >= token_data.token_expiration_date || Date.now() >= token_data.refresh_expiration_date) {
        return {
            err: "Token Expired"
        }
    }

    return {
        token_data
    }
}

module.exports = {
    hashPassword,
    verifyPassword,
    createUserToken,
    verifyUserToken
}
