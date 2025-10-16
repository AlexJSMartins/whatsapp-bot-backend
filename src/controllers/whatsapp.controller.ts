import { Request, Response } from 'express';
import { config } from '../config';
import { processMessage } from './bot.controller'; // <-- IMPORTANTE: Importe sua nova lógica!
import { sendTextMessage } from '../services/whatsapp.service';
import { saveMessage, updateConversationState } from '../services/firebase.service';

// Função para verificar o Webhook (GET) - SEM MUDANÇAS
export const verifyWebhook = (req: Request, res: Response) => {
    // ... seu código de verificação continua o mesmo ...
    console.log("Recebida requisição de verificação de Webhook...");
    
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === config.meta.verifyToken) {
        console.log("Webhook verificado com sucesso!");
        res.status(200).send(challenge);
    } else {
        console.error("Falha na verificação do Webhook. Tokens não correspondem.");
        res.sendStatus(403);
    }
};

export const sendMessageFromHuman = async (req: Request, res: Response) => {
    const { to, text } = req.body; // Recebe o destinatário e o texto do painel

    if (!to || !text) {
        return res.status(400).json({ error: 'Os campos "to" e "text" são obrigatórios.' });
    }

    try {
        // 1. Envia a mensagem para o cliente via API da Meta
        await sendTextMessage(to, text);

        // 2. Salva a mensagem enviada pelo humano no histórico do Firebase
        // Usamos 'model' como role para representar a "empresa"
        await saveMessage(to, 'model', { type: 'text', text });

        res.status(200).json({ success: true, message: 'Mensagem enviada com sucesso.' });
    } catch (error) {
        console.error("Erro ao enviar mensagem do atendente:", error);
        res.status(500).json({ error: 'Falha ao enviar mensagem.' });
    }
};

export const toggleBotStatus = async (req: Request, res: Response) => {
  const { userId } = req.params;
  const { status } = req.body; // Espera receber 'ACTIVE' ou 'PAUSED'

  if (!status || !['ACTIVE', 'PAUSED'].includes(status)) {
    return res.status(400).json({ error: 'Status inválido. Use "ACTIVE" ou "PAUSED".' });
  }

  try {
    await updateConversationState(userId, { botStatus: status });
    res.status(200).json({ success: true, message: `Bot status atualizado para ${status}` });
  } catch (error) {
    console.error("Erro ao alternar status do bot:", error);
    res.status(500).json({ error: 'Falha ao atualizar status do bot.' });
  }
};

// Função para receber eventos do Webhook (POST) - AQUI ESTÁ A MUDANÇA
export const handleWebhookEvent = (req: Request, res: Response) => {
    const body = req.body;

    if (body.object === 'whatsapp_business_account' && body.entry) {
        body.entry.forEach((entry: any) => {
            const change = entry.changes[0];
            
            if (change.field === 'messages' && change.value.messages) {
                const message = change.value.messages[0];
                
                if (message.type === 'text') {
                    const from = message.from; // Número do usuário
                    const msg_body = message.text.body; // Texto da mensagem

                    console.log(`Disparando lógica do bot para ${from}...`);
                    
                    // ===============================================
                    // AQUI A MÁGICA ACONTECE!
                    // Chamamos a função principal do bot e deixamos ela rodar.
                    processMessage(from, msg_body);
                    // ===============================================
                }
            }
        });
    }

    // Responde 200 OK IMEDIATAMENTE para a Meta.
    // Não espere o `processMessage` terminar.
    res.sendStatus(200);
};