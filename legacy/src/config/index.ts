import dotenv from 'dotenv';
dotenv.config();

export const config = {
    port: process.env.PORT || 3000,
    meta: {
        apiVersion: process.env.META_API_VERSION || 'v19.0',
        accessToken: process.env.META_ACCESS_TOKEN,
        verifyToken: process.env.META_VERIFY_TOKEN,
        phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    }
};