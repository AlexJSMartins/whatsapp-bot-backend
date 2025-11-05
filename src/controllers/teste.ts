// src/controllers/whatsapp.controller.ts

import { Request, Response } from 'express';
import axios from 'axios';
import admin from 'firebase-admin';
import { config } from '../config'; // Usado para 'apiVersion' e 'verifyToken'
import { processMessage } from './bot.controller';
import {
  // ✅ SUBSTITUÍDO: getTenantIdByPhoneNumberId
  getTenantConfigByPhoneNumberId, // ✅ NOVO
  saveMessage,
  updateConversationState,
  addTagToConversation,
  removeTagFromConversation,
  MessagePart,
  isMessageProcessed,
  markMessageAsProcessed,
  TenantConfig, // ✅ Importa o tipo
} from '../services/firebase.service';
import { uploadFileToHostGator } from '../services/storage.service';
import {
  sendTextMessage,
  sendImageMessage,
  sendDocumentMessage,
  sendAudioMessage,
  sendVideoMessage,
  markMessageAsRead,
  getMediaUrl,
  downloadMedia,
} from '../services/whatsapp.service';

/**
 * ✅ NOVA FUNÇÃO AUXILIAR
 * Busca o token de um tenant com base no conversationId (ex: 'tenant_123_numero')
 * Usado pelas funções do painel CRM.
 */
const getTenantTokenByConversationId = async (conversationId: string): Promise<string | null> => {
  const parts = conversationId.split('_');
  const tenantId = parts.length > 1 ? parts[0] : null;
  
  if (!tenantId) {
    console.warn(`[AUTH] Não foi possível extrair o tenantId de: ${conversationId}`);
    return null;
  }

  const tenantDoc = await admin.firestore().collection('tenants').doc(tenantId).get();
  if (!tenantDoc.exists) {
    console.warn(`[AUTH] Tenant ${tenantId} não encontrado no banco.`);
    return null;
  }

  return tenantDoc.data()?.accessToken || null;
};


/**
 * Verifica a assinatura do Webhook da Meta.
 */
export const verifyWebhook = (req: Request, res: Response) => {
  console.log("Recebida requisição de verificação de Webhook...");
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  // ✅ CORRETO: Usa o verifyToken do .env, que é global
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
export const handleWebhookEvent = async (req: Request, res: Response) => {
  const body = req.body;

  if (body.object === 'whatsapp_business_account' && body.entry) {
    try {
      const change = body.entry[0].changes[0];
      if (change.field === 'messages' && change.value.messages) {
        const message = change.value.messages[0];
        const phoneNumberId = change.value.metadata.phone_number_id;
        const from = message.from; // ID do cliente
        const wamid = message.id; // ID da mensagem única

        // ... (Lógica de Idempotência - wamid, isMessageProcessed) ...
        if (!wamid) {
          console.warn("Mensagem sem wamid, ignorando.");
          return res.sendStatus(200);
        }
        const alreadyProcessed = await isMessageProcessed(wamid);
        if (alreadyProcessed) {
          console.log(`[IDEMPOTÊNCIA] Mensagem duplicada ${wamid} ignorada.`);
          return res.sendStatus(200);
        }
        await markMessageAsProcessed(wamid);

        // =======================================================
        // 1. ✅ BUSCA A CONFIGURAÇÃO COMPLETA DO TENANT
        // =======================================================
        const tenantConfig: TenantConfig | null = await getTenantConfigByPhoneNumberId(phoneNumberId);

        // Validação do Tenant e suas chaves
        if (!tenantConfig) {
          console.error(`[CRÍTICO] Tenant não encontrado ou não configurado para o Phone ID: ${phoneNumberId}.`);
          return res.sendStatus(200);
        }
        if (!tenantConfig.accessToken || !tenantConfig.geminiApiKey) {
          console.error(`[CRÍTICO] Tenant ${tenantConfig.id} está sem 'accessToken' ou 'geminiApiKey' no banco.`);
          return res.sendStatus(200);
        }

        const tenantId = tenantConfig.id;
        console.log(`[${tenantId}] Nova mensagem recebida de ${from}:`, message);

        // ✅ Marca como lida (passando o token específico do tenant)
        await markMessageAsRead(message.id, tenantConfig.accessToken);

        const conversationId = `${tenantId}_${from}`;
        let userMessage: MessagePart | null = null;
        let triggerFunnelNow = false;

        // ================================
        // 🔹 1. Tratamento de mídias
        // ================================
        const mediaTypes = ['image', 'video', 'document', 'sticker'];
        if (mediaTypes.includes(message.type)) {
          console.log(`[${tenantId}] Usuário ${from} enviou uma mídia (${message.type}).`);

          let aviso;
          // ✅ Usa o botName e companyName do tenantConfig
          switch (message.type) {
            case 'image':
              aviso = `Oiê, tudo bem? 🥰 Sou a ${tenantConfig.botName || 'Assistente'}, consultora da ${tenantConfig.companyName || 'nossa empresa'}.💖 ... (texto da imagem)`;
              break;
            case 'video':
              aviso = `Oiê, tudo bem? 🥰 Sou a ${tenantConfig.botName || 'Assistente'}, consultora da ${tenantConfig.companyName || 'nossa empresa'}.💖 ... (texto do vídeo)`;
              break;
            case 'document':
              aviso = `Oiê, tudo bem? 🥰 Sou a ${tenantConfig.botName || 'Assistente'}, consultora da ${tenantConfig.companyName || 'nossa empresa'}.💖 ... (texto do documento)`;
              break;
            default:
              aviso = `Oiê, tudo bem? 🥰 Sou a ${tenantConfig.botName || 'Assistente'}, consultora da ${tenantConfig.companyName || 'nossa empresa'}.💖 ... (texto padrão)`;
          }

          // ✅ Envia o aviso (passando o token)
          await sendTextMessage(from, aviso, tenantConfig.accessToken);
          await saveMessage(conversationId, 'model', { type: 'text', text: aviso });
          console.log(`[${tenantId}] Mídia (${message.type}) tratada.`);
        }

        // ... (Lógica de capturar infos de contato 'contactName', 'profilePic') ...
        // ... (Lógica de atualizar o 'conversationState' com nome/foto) ...
        
        // ================================
        // 🔹 2. Tratamento de tipos de mensagem
        // ================================
        if (message.type === 'text') {
          userMessage = { type: 'text', text: message.text.body };
          console.log(`[${tenantId}] Mensagem de texto recebida de ${contactName}: "${userMessage.text}"`);

        } else if (message.type === 'audio') {
          console.log(`[${tenantId}] Áudio recebido de ${contactName}. Iniciando processamento...`);
          const mediaId = message.audio.id;
          let publicUrl = '';
          let mimeType = 'audio/ogg';
          let base64Data = '';

          try {
            // ✅ Passa o token para buscar a URL
            const mediaInfo = await getMediaUrl(mediaId, tenantConfig.accessToken);
            mimeType = mediaInfo.mimeType;

            // ✅ Passa o token para baixar a mídia
            const audioBuffer = await downloadMedia(mediaInfo.url, tenantConfig.accessToken);
            base64Data = audioBuffer.toString('base64');

            // ... (Lógica de upload para HostGator com 'mockFile') ...
            const mockFile = { /* ... */ } as Express.Multer.File;
            publicUrl = await uploadFileToHostGator(mockFile);
            
          } catch (uploadError) {
            console.error(`[${tenantId}] Falha ao processar áudio:`, uploadError);
            base64Data = '';
            publicUrl = 'falha_no_upload';
          }

          userMessage = {
            type: 'audio',
            text: '[Áudio do usuário]',
            mediaUrl: publicUrl,
            mimeType: mimeType,
            rawData: base64Data
          };

        } else if (message.type === 'interactive') {
          // ... (Sua lógica de 'list_reply' e 'button_reply') ...
          // (Ela já está correta, apenas gera o 'userMessage' e o 'triggerFunnelNow')
        }

        // ================================
        // 🔹 3. Roteia para o Bot Controller
        // ================================
        if (userMessage || triggerFunnelNow) {
          const messageToSend = userMessage || { type: 'text', text: 'Opção selecionada' };
          
          // ✅ Passa o objeto 'tenantConfig' completo para o processador
          processMessage(
            tenantId,
            from,
            conversationId,
            messageToSend,
            tenantConfig, // Passa o objeto inteiro
            triggerFunnelNow
          );
        } else {
          console.log(`[${tenantId}] Recebido tipo de mensagem não tratado ou sem texto: ${message.type}`);
        }
        
      } // Fim do 'if (change.field === 'messages')'
    } catch (error) {
      console.error("❌ Erro grave ao processar o webhook:", error);
    }
  }
  res.sendStatus(200);
};

/**
 * ✅ REFATORADO: Busca o token do tenant para autenticar
 */
export const getContactInfo = async (req: Request, res: Response) => {
  const conversationId = req.params.userId;
  const parts = conversationId.split('_');
  const tenantId = parts.length > 1 ? parts[0] : null;
  const waId = parts.length > 1 ? parts[parts.length - 1] : conversationId;

  if (!tenantId) {
    return res.status(400).json({ error: 'ID da conversa em formato inválido. Esperado: tenantId_waId' });
  }

  console.log(`Buscando info para waId: ${waId} (Tenant: ${tenantId})`);

  try {
    // Busca o token do tenant direto no banco
    const tenantDoc = await admin.firestore().collection('tenants').doc(tenantId).get();
    if (!tenantDoc.exists) {
      return res.status(404).json({ error: 'Configuração do tenant não encontrada.' });
    }
    const tenantAccessToken = tenantDoc.data()?.accessToken;
    if (!tenantAccessToken) {
      return res.status(500).json({ error: 'Token de acesso não configurado para este tenant.' });
    }

    const url = `https://graph.facebook.com/${config.meta.apiVersion}/${waId}?fields=name,profile_picture_url`;
    const response = await axios.get(url, {
      headers: { 'Authorization': `Bearer ${tenantAccessToken}` } // Usa o token do tenant
    });
    res.status(200).json(response.data);

  } catch (error: any) {
    if (error.response?.status === 404 || error.response?.data?.error?.code === 100) {
      console.warn(`[getContactInfo] Informações não encontradas para waId: ${waId}.`);
      res.status(200).json({ name: waId, id: waId });
    } else {
      console.error(`[getContactInfo] Erro ao buscar informações para waId ${waId}:`, error.response?.data || error.message);
      res.status(500).json({ error: 'Falha ao buscar informações do contato.' });
    }
  }
};

/**
 * ✅ REFATORADO: Busca o token do tenant antes de enviar
 */
export const sendMessageFromHuman = async (req: Request, res: Response) => {
  // 'to' aqui é o conversationId (ex: 'tenant_123_numero')
  const { to, text } = req.body;
  if (!to || !text) {
    return res.status(400).json({ error: 'Os campos "to" e "text" são obrigatórios.' });
  }

  // Extrai o waId (número do cliente) do conversationId
  const parts = to.split('_');
  const waId = parts.length > 1 ? parts[parts.length - 1] : to;

  try {
    // Busca o token do tenant usando o conversationId
    const tenantAccessToken = await getTenantTokenByConversationId(to);
    if (!tenantAccessToken) {
      throw new Error(`Token não encontrado para a conversa ${to}`);
    }

    await sendTextMessage(waId, text, tenantAccessToken); // Envia para o 'waId'
    await saveMessage(to, 'model', { type: 'text', text }); // Salva no 'conversationId'
    res.status(200).json({ success: true, message: 'Mensagem enviada com sucesso.' });
  } catch (error) {
    console.error("Erro ao enviar mensagem do atendente:", error);
    res.status(500).json({ error: 'Falha ao enviar mensagem.' });
  }
};

/**
 * ✅ REFATORADO: Busca o token do tenant antes de enviar
 */
export const sendMediaFromHuman = async (req: Request, res: Response) => {
  // 'to' aqui é o conversationId (ex: 'tenant_123_numero')
  const { to } = req.body;
  const file = req.file;

  if (!file || !to) {
    return res.status(400).json({ error: 'Faltando arquivo ou destinatário.' });
  }

  // Extrai o waId (número do cliente) do conversationId
  const parts = to.split('_');
  const waId = parts.length > 1 ? parts[parts.length - 1] : to;

  try {
    // Busca o token do tenant
    const tenantAccessToken = await getTenantTokenByConversationId(to);
    if (!tenantAccessToken) {
      throw new Error(`Token não encontrado para a conversa ${to}`);
    }

    const publicUrl = await uploadFileToHostGator(file);
    let messageType: 'image' | 'document' | 'video' | 'audio' = 'document';

    // Passa o 'waId' (número) e o 'tenantAccessToken' para as funções de envio
    if (file.mimetype.startsWith('image/')) {
      messageType = 'image';
      await sendImageMessage(waId, publicUrl, file.originalname, tenantAccessToken);
    } else if (file.mimetype.startsWith('audio/')) {
      messageType = 'audio';
      await sendAudioMessage(waId, publicUrl, tenantAccessToken);
    } else if (file.mimetype.startsWith('video/')) {
      messageType = 'video';
      await sendVideoMessage(waId, publicUrl, file.originalname, tenantAccessToken);
    } else {
      messageType = 'document';
      await sendDocumentMessage(waId, publicUrl, file.originalname, tenantAccessToken);
    }

    // Salva no histórico usando o 'to' (conversationId)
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
 * ✅ NÃO PRECISA DE MUDANÇA: Apenas manipula o Firebase.
 */
export const toggleBotStatus = async (req: Request, res: Response) => {
  const { userId } = req.params; // userId aqui é o conversationId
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

/**
 * Função para lidar com a atualização de tags
 * ✅ NÃO PRECISA DE MUDANÇA: Apenas manipula o Firebase.
 */
export const handleTagUpdate = async (req: Request, res: Response) => {
  const { conversationId } = req.params;
  const { tag, action } = req.body; // action será 'add' ou 'remove'

  if (!tag || !action || !['add', 'remove'].includes(action)) {
    return res.status(400).json({ error: 'Os campos "tag" e "action" (\'add\' ou \'remove\') são obrigatórios.' });
  }

  try {
    if (action === 'add') {
      await addTagToConversation(conversationId, tag);
    } else if (action === 'remove') {
      await removeTagFromConversation(conversationId, tag);
    }

    console.log(`[Tags] Tag '${tag}' foi '${action}' da conversa ${conversationId}`);
    res.status(200).json({ success: true, message: `Tag ${action} com sucesso.` });
  } catch (error) {
    console.error(`[Tags] Erro ao atualizar tags para ${conversationId}:`, error);
    res.status(500).json({ error: 'Falha ao atualizar tag.' });
  }
};