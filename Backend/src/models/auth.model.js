import mongoose from 'mongoose'

const floorAccountSchema = new mongoose.Schema({
    floorEmail: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    passwordHash: {
        type: String,
        required: true,
        select: false
    },
    floor: {
        type: Number,
        required: true,
        unique: true,
        enum: [-1, 0, 1, 2, 3]
    },
    staffList: {
        type: [{ type: String, trim: true }],
        default: []
    }
}, { timestamps: true })

const floorAccountModel = mongoose.model('floorAccount', floorAccountSchema)

export default floorAccountModel
