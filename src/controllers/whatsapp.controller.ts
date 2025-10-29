import { Request, Response } from 'express';
import axios from 'axios';
import { config } from '../config';
import { processMessage } from './bot.controller';
import { getTenantIdByPhoneNumberId, saveMessage, updateConversationState, addTagToConversation, removeTagFromConversation } from '../services/firebase.service';
import { uploadFileToHostGator } from '../services/storage.service';
import {
  sendTextMessage,
  sendImageMessage,
  sendDocumentMessage,
  sendAudioMessage,
  sendVideoMessage,
  markMessageAsRead,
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
/**
 * Recebe e processa eventos de mensagens do WhatsApp.
 * Atua como um roteador, identificando o "inquilino" (tenant),
 * o tipo de mensagem (texto, clique em lista), e encaminhando
 * para a lógica de processamento correta.
 */
export const handleWebhookEvent = async (req: Request, res: Response) => {
  const body = req.body;

  // Garante que o evento é uma mensagem válida do WhatsApp
  if (body.object === 'whatsapp_business_account' && body.entry) {
    try {
      const change = body.entry[0].changes[0];

      // Verifica se o evento é de mensagem
      if (change.field === 'messages' && change.value.messages) {
        const message = change.value.messages[0];
        const phoneNumberId = change.value.metadata.phone_number_id;
        const from = message.from; // ID do cliente

        if (message.id) {
          await markMessageAsRead(message.id);
        }

        // Consulta o Firebase para obter o tenantId associado a este número
        const tenantId = await getTenantIdByPhoneNumberId(phoneNumberId);

        if (tenantId) {
          const conversationId = `${tenantId}_${from}`;
          let userMessageText = '';
          let triggerFunnelNow = false; // Flag para iniciar o funil imediatamente

          // ================================
          // 🔹 1. Tratamento de mídias
          // ================================
          const mediaTypes = ['audio', 'image', 'video', 'document', 'sticker'];
          if (mediaTypes.includes(message.type)) {
            console.log(`[${tenantId}] Usuário ${from} enviou uma mídia (${message.type}).`);

            let aviso;
            switch (message.type) {
              case 'audio':
                aviso = "🎧 Ainda não consigo ouvir áudios 😅. Me envie sua mensagem em texto, por favor.";
                break;
              case 'image':
                aviso = "📸 Legal essa imagem! Mas preciso que me envie em texto pra eu entender melhor 😉.";
                break;
              case 'video':
                aviso = "🎥 Ainda não consigo assistir vídeos 😅. Pode me escrever o que deseja?";
                break;
              case 'document':
                aviso = "📄 Recebi seu arquivo! Mas pra continuar, preciso que me envie sua mensagem em texto, por favor.";
                break;
              default:
                aviso = "📎 No momento consigo entender apenas mensagens de texto 😅. Me envie sua mensagem escrita, por favor.";
            }

            // Marca como lida e envia resposta
            await markMessageAsRead(message.id);
            await sendTextMessage(from, aviso);

            // Salva no histórico
            await saveMessage(conversationId, 'model', { type: 'text', text: aviso });

            // Entra no fluxo genérico
            userMessageText = "fluxo generico";
            console.log(`[${tenantId}] Mídia (${message.type}) tratada — redirecionando para fluxo genérico.`);
          }

          // ================================
          // 🔹 2. Texto normal
          // ================================
          else if (message.type === 'text') {
            userMessageText = message.text.body;
            console.log(`[${tenantId}] Mensagem de texto recebida de ${from}: "${userMessageText}"`);
          }

          // ================================
          // 🔹 3. Mensagens interativas (listas, botões)
          // ================================
          else if (message.type === 'interactive' && message.interactive?.type === 'list_reply') {
            userMessageText = message.interactive.list_reply.title;
            const selectedProductId = message.interactive.list_reply.id;
            const productId = selectedProductId.startsWith('product_')
              ? selectedProductId.substring(8)
              : selectedProductId;

            console.log(`[${tenantId}] Usuário ${from} selecionou produto via lista: ${userMessageText} (ID: ${productId})`);

            await updateConversationState(conversationId, {
              currentProductId: productId,
              status: 'IN_FUNNEL',
              currentStep: 0
            });
            triggerFunnelNow = true;
          }

          else if (message.type === 'interactive' && message.interactive?.type === 'button_reply') {
            userMessageText = message.interactive.button_reply.title;
            const selectedButtonId = message.interactive.button_reply.id;
            console.log(`[${tenantId}] Usuário ${from} clicou no botão: ${userMessageText} (ID: ${selectedButtonId})`);
          }

          // ================================
          // 🔹 4. Encaminha para o processador
          // ================================
          if (userMessageText || triggerFunnelNow) {
            console.log(`[${tenantId}] Roteando para processMessage (triggerFunnelNow=${triggerFunnelNow})...`);
            processMessage(tenantId, from, conversationId, userMessageText, triggerFunnelNow);
          } else {
            console.log(`[${tenantId}] Tipo de mensagem não tratado: ${message.type}`);
          }

        } else {
          console.error(`❌ ERRO CRÍTICO: Phone Number ID (${phoneNumberId}) não registrado no Firebase.`);
        }
      } else {
        console.log("Evento recebido não é de mensagem:", change.field);
      }
    } catch (error) {
      console.error("❌ Erro grave ao processar o webhook:", error);
    }
  }

  // Retorna 200 OK para o WhatsApp
  res.sendStatus(200);
};


/**
 * Busca o nome e a URL da foto de perfil de um contato.
 */
export const getContactInfo = async (req: Request, res: Response) => {
  // Recebe o ID da conversa, ex: 'tenant_saviora_999999999999'
  const conversationId = req.params.userId; // O nome do parâmetro na rota é userId

  // Extrai o ID do usuário (WhatsApp ID) do ID da conversa
  const parts = conversationId.split('_');
  const waId = parts.length > 1 ? parts[parts.length - 1] : conversationId; // Pega a última parte ou usa o ID inteiro se não houver '_'

  console.log(`Buscando info para waId: ${waId} (extraído de ${conversationId})`);

  if (!config.meta.accessToken) {
    return res.status(500).json({ error: 'Token de acesso não configurado.' });
  }

  // Usa o waId extraído na URL da API
  const url = `https://graph.facebook.com/${config.meta.apiVersion}/${waId}?fields=name,profile_picture_url`;

  try {
    const response = await axios.get(url, {
      headers: { 'Authorization': `Bearer ${config.meta.accessToken}` }
    });
    res.status(200).json(response.data);
  } catch (error: any) {
    // Log específico para erro 404 (usuário não encontrado ou sem permissão)
    if (error.response?.status === 404 || error.response?.data?.error?.code === 100) {
      console.warn(`[getContactInfo] Informações não encontradas ou sem permissão para waId: ${waId}. (Erro Meta: ${error.response.data.error.message})`);
      // Retorna um objeto vazio ou com dados parciais para o frontend não quebrar
      res.status(200).json({ name: waId, id: waId }); // Retorna o próprio número como nome
    } else {
      console.error(`[getContactInfo] Erro ao buscar informações para waId ${waId}:`, error.response?.data || error.message);
      res.status(500).json({ error: 'Falha ao buscar informações do contato.' });
    }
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
export const sendMediaFromHuman = async (req: Request, res: Response) => {
  const { to } = req.body;
  const file = req.file;

  if (!file || !to) {
    return res.status(400).json({ error: 'Faltando arquivo ou destinatário.' });
  }

  try {
    console.log(`Iniciando upload para: ${to}, arquivo: ${file.originalname}`);
    const publicUrl = await uploadFileToHostGator(file);

    // Esta variável é compatível com o tipo MessagePart
    let messageType: 'image' | 'document' | 'video' | 'audio' = 'document';

    if (file.mimetype.startsWith('image/')) {
      messageType = 'image';
      await sendImageMessage(to, publicUrl, file.originalname);
    } else if (file.mimetype.startsWith('audio/')) {
      messageType = 'audio';
      await sendAudioMessage(to, publicUrl);
    } else if (file.mimetype.startsWith('video/')) {
      messageType = 'video';
      await sendVideoMessage(to, publicUrl, file.originalname);
    } else {
      messageType = 'document';
      await sendDocumentMessage(to, publicUrl, file.originalname);
    }

    // Salva a mensagem de mídia no histórico da conversa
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


// ✅ ADICIONE ESTA NOVA FUNÇÃO COMPLETA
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