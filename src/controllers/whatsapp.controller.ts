import { Request, Response } from 'express';
import axios from 'axios';
import { config } from '../config';
import { processMessage } from './bot.controller';
import { saveMessage, updateConversationState } from '../services/firebase.service';
import { uploadFileToHostGator } from '../services/storage.service';
import {
  sendTextMessage,
  sendImageMessage,
  sendDocumentMessage,
  sendAudioMessage,
  sendVideoMessage
} from '../services/whatsapp.service';

/**
 * Verifica a assinatura do Webhook da Meta.
 */
export const verifyWebhook = (req: Request, res: Response) => {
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

/**
 * Recebe e processa eventos de mensagens do WhatsApp.
 */
export const handleWebhookEvent = (req: Request, res: Response) => {
  const body = req.body;

  if (body.object === 'whatsapp_business_account' && body.entry) {
    body.entry.forEach((entry: any) => {
      const change = entry.changes[0];

      if (change.field === 'messages' && change.value.messages) {
        const message = change.value.messages[0];

        if (message.type === 'text') {
          const from = message.from;
          const msg_body = message.text.body;
          console.log(`Disparando lógica do bot para ${from}...`);
          processMessage(from, msg_body);
        }
      }
    });
  }
  res.sendStatus(200);
};

/**
 * Busca o nome e a URL da foto de perfil de um contato.
 */
export const getContactInfo = async (req: Request, res: Response) => {
  const { userId } = req.params;
  if (!config.meta.accessToken) {
    return res.status(500).json({ error: 'Token de acesso não configurado no servidor.' });
  }
  const url = `https://graph.facebook.com/${config.meta.apiVersion}/${userId}?fields=name,profile_picture_url`;
  try {
    const response = await axios.get(url, {
      headers: { 'Authorization': `Bearer ${config.meta.accessToken}` }
    });
    res.status(200).json(response.data);
  } catch (error: any) {
    console.error("Erro ao buscar informações do contato:", error.response?.data || error.message);
    res.status(500).json({ error: 'Falha ao buscar informações do contato.' });
  }
};

/**
 * Envia uma mensagem de texto a partir do painel CRM.
 */
export const sendMessageFromHuman = async (req: Request, res: Response) => {
  const { to, text } = req.body;
  if (!to || !text) {
    return res.status(400).json({ error: 'Os campos "to" e "text" são obrigatórios.' });
  }
  try {
    await sendTextMessage(to, text);
    await saveMessage(to, 'model', { type: 'text', text });
    res.status(200).json({ success: true, message: 'Mensagem enviada com sucesso.' });
  } catch (error) {
    console.error("Erro ao enviar mensagem do atendente:", error);
    res.status(500).json({ error: 'Falha ao enviar mensagem.' });
  }
};

/**
 * Recebe um arquivo do painel CRM, faz o upload, envia para o cliente e salva no histórico.
 */
/**
 * Recebe um arquivo do painel CRM, faz o upload, envia para o cliente e salva no histórico.
 */
export const sendMediaFromHuman = async (req: Request, res: Response) => {
  const { to } = req.body;
  const file = req.file;

  if (!file || !to) {
    return res.status(400).json({ error: 'Faltando arquivo ou destinatário.' });
  }

  try {
    console.log(`Iniciando upload para: ${to}, arquivo: ${file.originalname}`);
    const publicUrl = await uploadFileToHostGator(file);

    // ✅ Esta variável agora é compatível com o tipo MessagePart
    let messageType: 'image' | 'document' | 'video' | 'audio' = 'document';

    if (file.mimetype.startsWith('image/')) {
      messageType = 'image';
      await sendImageMessage(to, publicUrl, file.originalname);
    } else if (file.mimetype.startsWith('audio/')) {
      messageType = 'audio';
      await sendAudioMessage(to, publicUrl);
    } else if (file.mimetype.startsWith('video/')) {
      messageType = 'video';
      await sendVideoMessage(to, publicUrl, file.originalname); // ✅ Esta chamada agora funciona
    } else {
      messageType = 'document';
      await sendDocumentMessage(to, publicUrl, file.originalname);
    }

    // ✅ O objeto que passamos para saveMessage agora é válido
    await saveMessage(to, 'model', {
      type: messageType,
      text: file.originalname,
      mediaUrl: publicUrl
    });

    res.status(200).json({ success: true, url: publicUrl });
  } catch (error) {
    console.error("❌ Erro ao processar upload de mídia:", error);
    res.status(500).json({ error: 'Falha ao processar o arquivo.' });
  }
};

/**
 * Alterna o status do bot entre 'ACTIVE' e 'PAUSED' para uma conversa.
 */
export const toggleBotStatus = async (req: Request, res: Response) => {
  const { userId } = req.params;
  const { status } = req.body;

  if (!status || !['ACTIVE', 'PAUSED'].includes(status)) {
    return res.status(400).json({ error: 'Status inválido. Use "ACTIVE" ou "PAUSED".' });
  }

  try {
    await updateConversationState(userId, { botStatus: status });
    console.log(`Status do bot para ${userId} atualizado para: ${status}`);
    res.status(200).json({ success: true, message: `Bot status atualizado para ${status}` });
  } catch (error) {
    console.error("Erro ao alternar status do bot:", error);
    res.status(500).json({ error: 'Falha ao atualizar status do bot.' });
  }
};