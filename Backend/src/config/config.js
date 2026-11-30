import 'dotenv/config'

const frontendOrigin = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
    .trim()
    .replace(/\/+$/, '')

if(!process.env.MONGO_URI){
    console.error('MONGO_URI is not defined in environment variable');
}

if(!process.env.OPENROUTER_API_KEY){
    console.error('OPENROUTER_API_KEY is not defined in environment variable');
}

if(!process.env.GOOGLE_DRIVE_FOLDER_ID){
    console.error('GOOGLE_DRIVE_FOLDER_ID is not defined in environment variable');
}

const config = {
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    MONGO_URI: process.env.MONGO_URI,
    GOOGLE_DRIVE_FOLDER_ID: process.env.GOOGLE_DRIVE_FOLDER_ID,
    GOOGLE_SHEET_ID: process.env.GOOGLE_SHEET_ID,
    GOOGLE_SHEET_RANGE: process.env.GOOGLE_SHEET_RANGE || 'Sheet1!A:I',
    GOOGLE_OAUTH_CLIENT_ID: process.env.GOOGLE_OAUTH_CLIENT_ID,
    GOOGLE_OAUTH_CLIENT_SECRET: process.env.GOOGLE_OAUTH_CLIENT_SECRET,
    GOOGLE_OAUTH_REFRESH_TOKEN: process.env.GOOGLE_OAUTH_REFRESH_TOKEN,
    JWT_SECRET: process.env.JWT_SECRET,
    ADMIN_REGISTRATION_KEY: process.env.ADMIN_REGISTRATION_KEY,
    FRONTEND_ORIGIN: frontendOrigin
}

export default config;
