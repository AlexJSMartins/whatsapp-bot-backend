import { Router } from 'express';
import { verifyWebhook, handleWebhookEvent, sendMessageFromHuman, toggleBotStatus } from '../../controllers/whatsapp.controller';

const router = Router();

// Rota para verificação do webhook (exigida pela Meta)
router.get('/webhook', verifyWebhook);

// Rota para receber as mensagens e eventos do WhatsApp
router.post('/webhook', handleWebhookEvent);

// Rota para enviar mensagens manualmente
router.post('/message', sendMessageFromHuman);

// Rota para alterar o status do bot (ativar/pausar)
router.post('/conversation/:userId/status', toggleBotStatus);

export default router;