import { Router } from "express";
import {
    loginFloorController,
    registerFloorController,
    requireAdminRegistrationKey,
    getFloorSessionController,
    logoutFloorController,
    requireFloorAuth
} from '../controllers/auth.controller.js'

const authRouter = Router()

authRouter.post('/register', requireAdminRegistrationKey, registerFloorController)
authRouter.post('/login', loginFloorController)
authRouter.get('/session', requireFloorAuth, getFloorSessionController)
authRouter.post('/logout', logoutFloorController)

export default authRouter;
