import { randomBytes, scrypt as nodeScrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import jwt from 'jsonwebtoken'
import config from '../config/config.js'
import floorAccountModel from '../models/auth.model.js'

const scrypt = promisify(nodeScrypt)
const passwordKeyLength = 64
const scryptOptions = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const authCookieName = 'floor_auth'
const isProduction = process.env.NODE_ENV === 'production'
const authCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/'
}

function getAuthCookie(req) {
    const cookieHeader = req.headers.cookie ?? ''
    const cookiePart = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${authCookieName}=`))
    return cookiePart ? cookiePart.slice(authCookieName.length + 1) : null
}

async function hashPassword(password) {
    const salt = randomBytes(16)
    const hash = await scrypt(password, salt, passwordKeyLength, scryptOptions)
    return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`
}

async function verifyPassword(password, storedHash) {
    const [algorithm, saltHex, hashHex] = storedHash.split('$')
    if (algorithm !== 'scrypt' || !saltHex || !hashHex) return false

    const salt = Buffer.from(saltHex, 'hex')
    const expectedHash = Buffer.from(hashHex, 'hex')
    const actualHash = await scrypt(password, salt, expectedHash.length, scryptOptions)
    return actualHash.length === expectedHash.length && timingSafeEqual(actualHash, expectedHash)
}

function publicAccount(account) {
    return {
        id: account.id,
        floorEmail: account.floorEmail,
        floor: account.floor,
        staffList: account.staffList
    }
}

export async function registerFloorController(req, res) {
    const { floorEmail, password, floor, staffList = [] } = req.body ?? {}
    const normalizedEmail = typeof floorEmail === 'string' ? floorEmail.trim().toLowerCase() : ''
    const parsedFloor = Number(floor)

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({ message: 'floorEmail must be a valid email address' })
    }
    if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ message: 'password must be at least 8 characters long' })
    }
    if (!Number.isInteger(parsedFloor) || ![-1, 0, 1, 2, 3].includes(parsedFloor)) {
        return res.status(400).json({ message: 'floor must be one of -1, 0, 1, 2, or 3' })
    }
    if (!Array.isArray(staffList) || staffList.length > 100 || staffList.some((name) => typeof name !== 'string' || !name.trim())) {
        return res.status(400).json({ message: 'staffList must be an array of up to 100 non-empty names' })
    }

    try {
        const account = await floorAccountModel.create({
            floorEmail: normalizedEmail,
            passwordHash: await hashPassword(password),
            floor: parsedFloor,
            staffList: staffList.map((name) => name.trim())
        })

        return res.status(201).json({
            message: 'Floor account registered',
            account: publicAccount(account)
        })
    } catch (error) {
        if (error.code === 11000) {
            const duplicateField = error.keyPattern?.floorEmail ? 'floorEmail' : 'floor'
            return res.status(409).json({ message: `A floor account with this ${duplicateField} already exists` })
        }
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message })
        }

        console.error('Floor registration failed:', error.message)
        return res.status(500).json({ message: 'Could not register floor account' })
    }
}

function parseAdminFloorParam(floorParam) {
    const floor = Number(floorParam)
    return Number.isInteger(floor) && [-1, 0, 1, 2, 3].includes(floor) ? floor : null
}

export async function getFloorForAdminController(req, res) {
    const floor = parseAdminFloorParam(req.params.floor)
    if (floor === null) {
        return res.status(400).json({ message: 'floor must be one of -1, 0, 1, 2, or 3' })
    }

    try {
        const account = await floorAccountModel.findOne({ floor })
        if (!account) return res.status(404).json({ message: 'Floor account not found' })
        return res.status(200).json({ account: publicAccount(account) })
    } catch (error) {
        console.error('Could not load floor for admin:', error.message)
        return res.status(500).json({ message: 'Could not load floor account' })
    }
}

export async function editFloorController(req, res) {
    const floor = parseAdminFloorParam(req.params.floor)
    const body = req.body ?? {}
    const hasStaffList = Object.hasOwn(body, 'staffList')
    const hasPassword = Object.hasOwn(body, 'password')

    if (floor === null) {
        return res.status(400).json({ message: 'floor must be one of -1, 0, 1, 2, or 3' })
    }
    if (!hasStaffList && !hasPassword) {
        return res.status(400).json({ message: 'Provide staffList, a new password, or both' })
    }
    if (Object.keys(body).some((key) => !['staffList', 'password'].includes(key))) {
        return res.status(400).json({ message: 'Only staffList and password can be updated' })
    }
    if (hasStaffList && (!Array.isArray(body.staffList) || body.staffList.length > 100 || body.staffList.some((name) => typeof name !== 'string' || !name.trim()))) {
        return res.status(400).json({ message: 'staffList must be an array of up to 100 non-empty names' })
    }
    if (hasPassword && (typeof body.password !== 'string' || body.password.length < 8)) {
        return res.status(400).json({ message: 'password must be at least 8 characters long' })
    }

    try {
        const account = await floorAccountModel.findOne({ floor }).select('+passwordHash')
        if (!account) return res.status(404).json({ message: 'Floor account not found' })

        if (hasStaffList) {
            account.staffList = [...new Set(body.staffList.map((name) => name.trim()))]
        }
        if (hasPassword) {
            account.passwordHash = await hashPassword(body.password)
        }

        await account.save()
        return res.status(200).json({
            message: 'Floor account updated',
            account: publicAccount(account)
        })
    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message })
        }
        console.error('Floor update failed:', error.message)
        return res.status(500).json({ message: 'Could not update floor account' })
    }
}

export async function loginFloorController(req, res) {
    const { emailId, password } = req.body ?? {}
    const normalizedEmail = typeof emailId === 'string' ? emailId.trim().toLowerCase() : ''

    if (!normalizedEmail || typeof password !== 'string') {
        return res.status(400).json({ message: 'emailId and password are required' })
    }
    if (!config.JWT_SECRET) {
        return res.status(503).json({ message: 'JWT_SECRET is not configured on the server' })
    }

    try {
        const account = await floorAccountModel
            .findOne({ floorEmail: normalizedEmail })
            .select('+passwordHash')

        const passwordMatches = account && await verifyPassword(password, account.passwordHash)
        if (!passwordMatches) {
            return res.status(401).json({ message: 'Invalid email or password' })
        }

        const safeAccount = publicAccount(account)
        const token = jwt.sign(
            { floor: account.floor, floorEmail: account.floorEmail, role: 'floor' },
            config.JWT_SECRET,
            { subject: account.id, expiresIn: '12h' }
        )

        res.cookie(authCookieName, token, { ...authCookieOptions, maxAge: 12 * 60 * 60 * 1000 })
        return res.status(200).json({ message: 'Login successful', account: safeAccount })
    } catch (error) {
        console.error('Floor login failed:', error.message)
        return res.status(500).json({ message: 'Could not log in' })
    }
}

export async function getFloorSessionController(req, res) {
    try {
        const account = await floorAccountModel.findById(req.floorAuth.sub)
        if (!account) {
            res.clearCookie(authCookieName, authCookieOptions)
            return res.status(401).json({ message: 'Floor session is no longer valid' })
        }

        return res.status(200).json({ account: publicAccount(account) })
    } catch (error) {
        console.error('Could not load floor session:', error.message)
        return res.status(500).json({ message: 'Could not load floor session' })
    }
}

export function logoutFloorController(req, res) {
    res.clearCookie(authCookieName, authCookieOptions)
    return res.status(200).json({ message: 'Logged out' })
}

export function requireFloorAuth(req, res, next) {
    if (!config.JWT_SECRET) {
        return res.status(503).json({ message: 'JWT_SECRET is not configured on the server' })
    }

    const token = getAuthCookie(req)
    if (!token) {
        return res.status(401).json({ message: 'Sign in is required' })
    }

    try {
        const payload = jwt.verify(token, config.JWT_SECRET)
        if (payload.role !== 'floor' || !payload.sub) {
            return res.status(401).json({ message: 'Invalid floor session' })
        }

        req.floorAuth = payload
        return next()
    } catch {
        return res.status(401).json({ message: 'Floor session expired or invalid' })
    }
}

export function requireAdminRegistrationKey(req, res, next) {
    const expectedKey = config.ADMIN_REGISTRATION_KEY
    const suppliedKey = req.get('x-admin-key') ?? ''

    if (!expectedKey) {
        return res.status(503).json({ message: 'ADMIN_REGISTRATION_KEY is not configured on the server' })
    }

    const expectedBuffer = Buffer.from(expectedKey)
    const suppliedBuffer = Buffer.from(suppliedKey)
    if (expectedBuffer.length !== suppliedBuffer.length || !timingSafeEqual(expectedBuffer, suppliedBuffer)) {
        return res.status(403).json({ message: 'Admin authorization required' })
    }

    next()
}
