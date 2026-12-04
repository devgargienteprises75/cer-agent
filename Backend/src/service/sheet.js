import { fileURLToPath } from 'node:url'
import { google } from 'googleapis'
import config from '../config/config.js'

const defaultKeyFile = fileURLToPath(new URL('../../service-client.json', import.meta.url))
const oauthCredentials = [
    config.GOOGLE_OAUTH_CLIENT_ID,
    config.GOOGLE_OAUTH_CLIENT_SECRET,
    config.GOOGLE_OAUTH_REFRESH_TOKEN
]
const hasOAuthCredentials = oauthCredentials.some(Boolean)

let auth
if (hasOAuthCredentials) {
    if (oauthCredentials.some((value) => !value)) {
        throw new Error('Set GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, and GOOGLE_OAUTH_REFRESH_TOKEN together')
    }

    auth = new google.auth.OAuth2(
        config.GOOGLE_OAUTH_CLIENT_ID,
        config.GOOGLE_OAUTH_CLIENT_SECRET
    )
    auth.setCredentials({ refresh_token: config.GOOGLE_OAUTH_REFRESH_TOKEN })
} else {
    auth = new google.auth.GoogleAuth({
        keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS || defaultKeyFile,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
    })
}

const sheets = google.sheets({ version: 'v4', auth })

function getSheetDate(date) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(new Date(date))
}

export async function appendCerDataToSheet(record) {
    if (!config.GOOGLE_SHEET_ID) {
        throw new Error('GOOGLE_SHEET_ID is not configured')
    }

    const values = [[
        getSheetDate(record.date),
        record.floor,
        record.productCode || '',
        record.productName || '',
        record.isNewProduct ? 'Yes' : 'No',
        record.exitCategory || '',
        record.description,
        record.salesPersonName,
        record.isNewProduct ? record.imageUrl || '' : ''
    ]]

    const response = await sheets.spreadsheets.values.append({
        spreadsheetId: config.GOOGLE_SHEET_ID,
        range: config.GOOGLE_SHEET_RANGE,
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        requestBody: { values }
    })

    if (!record.isNewProduct) {
        const appendedRange = response.data.updates?.updatedRange
        const rangeMatch = appendedRange?.match(/^(.*)!A(\d+):I\d+$/)
        if (!rangeMatch) {
            throw new Error(`Could not determine the appended row from Google Sheets response: ${appendedRange || 'missing updatedRange'}`)
        }

        const [, sheetReference, rowNumber] = rangeMatch
        const productNameFormula = `=IF(C${rowNumber}="","",VLOOKUP(C${rowNumber},'Item Master'!A:B,2,0))`
        await sheets.spreadsheets.values.update({
            spreadsheetId: config.GOOGLE_SHEET_ID,
            range: `${sheetReference}!D${rowNumber}`,
            valueInputOption: 'USER_ENTERED',
            requestBody: { values: [[productNameFormula]] }
        })
    }

    return response.data
}
