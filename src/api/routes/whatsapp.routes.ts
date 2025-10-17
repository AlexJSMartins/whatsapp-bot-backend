import { Router } from 'express';
import multer from 'multer';
import {
    verifyWebhook,
    handleWebhookEvent,
    sendMessageFromHuman,
    toggleBotStatus,
    getContactInfo,
    sendMediaFromHuman,

} from '../../controllers/whatsapp.controller';

const router = Router();

// ✅ 2. Configure o multer para armazenar o arquivo na memória
const upload = multer({ storage: multer.memoryStorage() });

// Rota para verificação do webhook (exigida pela Meta)
router.get('/webhook', verifyWebhook);

// Rota para receber as mensagens e eventos do WhatsApp
router.post('/webhook', handleWebhookEvent);

// Rota para enviar mensagens manualmente
router.post('/message', sendMessageFromHuman);

// Rota para alterar o status do bot (ativar/pausar)
router.post('/conversation/:userId/status', toggleBotStatus);

router.get('/contact/:userId', getContactInfo);

// A rota usa o middleware 'upload.single('file')' para processar o arquivo
router.post('/media', upload.single('file'), sendMediaFromHuman);

export default router;