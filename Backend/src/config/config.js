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

if(!process.env.IMAGEKIT_PRIVATE_KEY){
    console.error('IMAGEKIT_PRIVATE_KEY is not defined in environment variable')
}

const config = {
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    MONGO_URI: process.env.MONGO_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    ADMIN_REGISTRATION_KEY: process.env.ADMIN_REGISTRATION_KEY,
    FRONTEND_ORIGIN: frontendOrigin,
    IMAGEKIT_PRIVATE_KEY: process.env.IMAGEKIT_PRIVATE_KEY,
    IMAGEKIT_PUBLIC_KEY: process.env.IMAGEKIT_PUBLIC_KEY
}

export default config;
