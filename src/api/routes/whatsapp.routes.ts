import { Router } from 'express';
import multer from 'multer';
import {
    verifyWebhook,
    handleWebhookEvent,
    sendMessageFromHuman,
    toggleBotStatus,
    getContactInfo,
    sendMediaFromHuman,
    handleTagUpdate,
    

} from '../../controllers/whatsapp.controller';

const router = Router();

//  multer para armazenar o arquivo na memória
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

// Rota para adicionar ou remover tags de uma conversa
router.post('/conversation/:conversationId/tags', handleTagUpdate);

export default router;