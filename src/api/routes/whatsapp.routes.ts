import { Router } from 'express';
import { verifyWebhook, handleWebhookEvent } from '../../controllers/whatsapp.controller';

const router = Router();

// Rota para verificação do webhook (exigida pela Meta)
router.get('/webhook', verifyWebhook);

// Rota para receber as mensagens e eventos do WhatsApp
router.post('/webhook', handleWebhookEvent);

export default router;