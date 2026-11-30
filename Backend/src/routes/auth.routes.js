import { Router } from "express";
import {
    loginFloorController,
    registerFloorController,
    getFloorForAdminController,
    editFloorController,
    requireAdminRegistrationKey,
    getFloorSessionController,
    logoutFloorController,
    requireFloorAuth
} from '../controllers/auth.controller.js'

const authRouter = Router()

authRouter.post('/admin/verify', requireAdminRegistrationKey, (req, res) => {
    return res.status(200).json({ message: 'Admin authorization successful' })
})
authRouter.post('/register', requireAdminRegistrationKey, registerFloorController)
authRouter.get('/floors/:floor', requireAdminRegistrationKey, getFloorForAdminController)
authRouter.patch('/floors/:floor', requireAdminRegistrationKey, editFloorController)
authRouter.post('/login', loginFloorController)
authRouter.get('/session', requireFloorAuth, getFloorSessionController)
authRouter.post('/logout', logoutFloorController)

export default authRouter;
