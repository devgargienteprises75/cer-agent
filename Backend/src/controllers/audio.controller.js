import cerModel from '../models/cer.model.js'
import floorAccountModel from '../models/auth.model.js'
import decideCat from '../service/ai.service.js'
import saveImage from '../service/imagekit.js'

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
    const { isNewProduct, productCode, productName, salesPersonName, description, custName, custContact } = fields
    const newProduct = isNewProduct === true || isNewProduct === 'true'
    const salesperson = typeof salesPersonName === 'string' ? salesPersonName.trim() : ''
    const descriptionText = typeof description === 'string' ? description.trim() : ''
    const customerName = typeof custName === 'string' ? custName.trim() : ''
    const customerContact = typeof custContact === 'string' ? custContact.trim() : ''

    if (isNewProduct !== true && isNewProduct !== false && isNewProduct !== 'true' && isNewProduct !== 'false') {
        return res.status(400).json({ message: 'isNewProduct must be true or false' })
    }
    if (newProduct && (typeof productName !== 'string' || !productName.trim())) {
        return res.status(400).json({ message: 'productName is required for a new product' })
    }
    if (!newProduct && (typeof productCode !== 'string' || !productCode.trim())) {
        return res.status(400).json({ message: 'productCode is required for an existing product' })
    }
    if (!newProduct && (!salesperson || !descriptionText)) {
        return res.status(400).json({ message: 'salesPersonName and description are required' })
    }
    if (req.file && !Buffer.isBuffer(req.file.buffer)) {
        return res.status(400).json({ message: 'The uploaded image is invalid' })
    }

    let stage = 'database_save'
    try {
        const floorAccount = await floorAccountModel.findById(req.floorAuth.sub)
        if (!floorAccount) {
            return res.status(401).json({ message: 'Floor account no longer exists; sign in again' })
        }
        if (salesperson && !floorAccount.staffList.includes(salesperson)) {
            return res.status(400).json({ message: 'salesPersonName must be selected from this floor\'s staff list' })
        }

        let category;
        if(!newProduct) {
            category = await decideCat({ description: descriptionText })
        };

        let imageKitFile
        if (newProduct && req.file) {
            stage = 'imagekit_upload'
            imageKitFile = await saveImage({
                buffer: req.file.buffer,
                fileName: req.file.originalname
            })
            stage = 'database_save'
        }

        const data = await cerModel.create({
            date: new Date(),
            floor: floorAccount.floor,
            isNewProduct: newProduct,
            productCode: newProduct ? undefined : productCode.trim(),
            productName: newProduct ? productName.trim() : undefined,
            salesPersonName: salesperson,
            exitCategory: newProduct ? "New Requirement" : category.content,
            description: descriptionText,
            custName: newProduct ? customerName : '',
            custContact: newProduct ? customerContact : '',
            imageUrl: imageKitFile?.url,
            imageKitFileId: imageKitFile?.fileId
        })

        return res.status(201).json({ message: 'Data saved successfully', data })
    } catch (error) {
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message })
        }

        const details = error.response?.data?.error?.message || error.message
        console.error(`Could not complete ${stage}:`, details)
        return res.status(stage === 'imagekit_upload' ? 502 : 500).json({
            message: stage === 'imagekit_upload'
                ? 'Could not upload the image to ImageKit'
                : 'Could not save the record',
            details
        })
    }
}
