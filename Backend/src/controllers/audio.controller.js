import cerModel from '../models/cer.model.js'
import floorAccountModel from '../models/auth.model.js'
import decideCat from '../service/ai.service.js'
import { deleteImage, uploadImage } from '../service/saveImages.js'
import { appendCerDataToSheet } from '../service/sheet.js'
import config from '../config/config.js'

export async function uploadDataController(req, res) {
    const formFields = req.body ?? {}
    let jsonFields = {}

    if (formFields.data !== undefined) {
        try {
            jsonFields = typeof formFields.data === 'string'
                ? JSON.parse(formFields.data)
                : formFields.data
        } catch {
            return res.status(400).json({ message: 'The "data" form field must contain valid JSON' })
        }
        if (!jsonFields || typeof jsonFields !== 'object' || Array.isArray(jsonFields)) {
            return res.status(400).json({ message: 'The "data" form field must contain a JSON object' })
        }
    }

    const fields = { ...jsonFields, ...formFields }
    const { isNewProduct, productCode, productName, salesPersonName, description } = fields
    const newProduct = isNewProduct === true || isNewProduct === 'true'

    if (isNewProduct !== true && isNewProduct !== false && isNewProduct !== 'true' && isNewProduct !== 'false') {
        return res.status(400).json({ message: 'isNewProduct must be true or false' })
    }
    if (newProduct && (typeof productName !== 'string' || !productName.trim())) {
        return res.status(400).json({ message: 'productName is required for a new product' })
    }
    if (!newProduct && (typeof productCode !== 'string' || !productCode.trim())) {
        return res.status(400).json({ message: 'productCode is required for an existing product' })
    }
    if (typeof salesPersonName !== 'string' || !salesPersonName.trim() || typeof description !== 'string' || !description.trim()) {
        return res.status(400).json({ message: 'salesPersonName and description are required' })
    }
    if (newProduct && !req.file) {
        return res.status(400).json({ message: 'An image is required for a new product' })
    }
    if (!config.GOOGLE_SHEET_ID) {
        return res.status(503).json({ message: 'Google Sheets is not configured: set GOOGLE_SHEET_ID on the backend' })
    }

    let driveFile
    let stage = 'category'
    try {
        const floorAccount = await floorAccountModel.findById(req.floorAuth.sub)
        if (!floorAccount) {
            return res.status(401).json({ message: 'Floor account no longer exists; sign in again' })
        }
        if (!floorAccount.staffList.includes(salesPersonName.trim())) {
            return res.status(400).json({ message: 'salesPersonName must be selected from this floor\'s staff list' })
        }

        let category;
        if(!newProduct) {
            category = await decideCat({ description: description.trim() })
        };

        if (newProduct) {
            stage = 'google_drive_upload'
            driveFile = await uploadImage(req.file)
        }

        stage = 'database_save'
        const data = await cerModel.create({
            date: new Date(),
            floor: floorAccount.floor,
            isNewProduct: newProduct,
            productCode: newProduct ? undefined : productCode.trim(),
            productName: newProduct ? productName.trim() : undefined,
            salesPersonName: salesPersonName.trim(),
            exitCategory: newProduct ? "New Requirement" : category.content,
            description: description.trim(),
            imageUrl: driveFile?.url,
            imageDriveFileId: driveFile?.id
        })

        try {
            await appendCerDataToSheet(data)
        } catch (sheetError) {
            const details = sheetError.response?.data?.error?.message || sheetError.message
            console.error('Database save succeeded but Google Sheets append failed:', details)
            return res.status(502).json({
                message: 'Entry was saved in the database, but Google Sheets append failed. Do not submit this entry again.',
                databaseSaved: true,
                sheetSaved: false,
                data,
                details
            })
        }

        return res.status(201).json({ message: 'Data saved successfully', sheetSaved: true, data })
    } catch (error) {
        if (driveFile?.id) {
            try {
                await deleteImage(driveFile.id)
            } catch (cleanupError) {
                console.error('Could not remove orphaned Drive upload:', cleanupError.message)
            }
        }

        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message })
        }

        const details = error.response?.data?.error?.message || error.message
        console.error(`Could not complete ${stage}:`, details)
        return res.status(stage === 'google_drive_upload' ? 502 : 500).json({
            message: stage === 'google_drive_upload'
                ? 'Google Drive rejected the image upload'
                : 'Could not save the record',
            details
        })
    }
}
