import { Router } from "express";
import {
    loginFloorController,
    registerFloorController,
    requireAdminRegistrationKey
} from '../controllers/auth.controller.js'

const authRouter = Router()

authRouter.post('/register', requireAdminRegistrationKey, registerFloorController)
authRouter.post('/login', loginFloorController)

export default authRouter;
