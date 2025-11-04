// src/controllers/whatsapp.controller.ts
import { Request, Response } from 'express';
import axios from 'axios';
import admin from 'firebase-admin';
import { config } from '../config';
import { processMessage } from './bot.controller';
import { 
  getTenantIdByPhoneNumberId, 
  saveMessage, 
  updateConversationState, 
  addTagToConversation, 
  removeTagFromConversation,
  MessagePart,
  isMessageProcessed,
  markMessageAsProcessed,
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
        const wamid = message.id; // ID da mensagem única

        // =======================================================
        //  LÓGICA DE IDEMPOTÊNCIA (O "PORTÃO")
        // =======================================================
        
        // Se não tiver ID, é melhor não processar para evitar erros
        if (!wamid) {
          console.warn("Mensagem recebida sem 'wamid' (ID da mensagem). Ignorando.");
          return res.sendStatus(200); // Responde OK para a Meta
        }

        // Verifica se o ID já está no nosso banco 'processed_messages'
        const alreadyProcessed = await isMessageProcessed(wamid);
        
        if (alreadyProcessed) {
          // Se já processamos, apenas ignore e avise o WhatsApp que está tudo OK
          console.log(`[IDEMPOTÊNCIA] Mensagem duplicada ${wamid} recebida. Ignorando.`);
          return res.sendStatus(200);
        }
        
        // =======================================================
        //  MARCA COMO PROCESSADA IMEDIATAMENTE
        // =======================================================
        // Se a mensagem é nova, marca ela como processada IMEDIATAMENTE,
        // antes de começar o trabalho pesado.
        await markMessageAsProcessed(wamid);

        

        // 1. Consulta o Firebase para obter o tenantId associado a este número
        const tenantId = await getTenantIdByPhoneNumberId(phoneNumberId);

        if (tenantId) {
          console.log(`[${tenantId}] Nova mensagem recebida de ${from}:`, message);

          // Marca a mensagem como lida (tick azul) IMEDIATAMENTE.
          await markMessageAsRead(message.id);


          const conversationId = `${tenantId}_${from}`;
          let userMessageText = '';
          let userMessage: MessagePart | null = null;
          let triggerFunnelNow = false; // Flag para iniciar o funil imediatamente


          // ================================
          // 🔹 1. Tratamento de mídias
          // ================================
          const mediaTypes = ['image', 'video', 'document', 'sticker'];
          if (mediaTypes.includes(message.type)) {
            console.log(`[${tenantId}] Usuário ${from} enviou uma mídia (${message.type}).`);

            let aviso;
            switch (message.type) {

              case 'image':
                aviso = `Oiê, tudo bem? 🥰 Sou a ${(config as any).botName || 'Bruna'}, consultora da ${(config as any).companyName || 'Saviora'}.💖
Vi que você me mandou uma imagem! 📸 Sabe o que acontece? Por algum motivo ela não tá carregando direito aqui pra mim... que coisa! 😅

Você pode me descrever por texto o que é, ou me mandar sua dúvida por escrito, por favor? Assim eu já leio e te respondo bem rapidinho!

Fico no aguardo! 😘`;
                break;
              case 'video':
                aviso = `Oiê, tudo bem? 🥰 Sou a ${(config as any).botName || 'Bruna'}, consultora da ${(config as any).companyName || 'Saviora'}.💖
Menina, vi que você mandou um vídeo! 🎥 Sabe o que acontece? Minha conexão tá um pouco lenta agora e ele não tá carregando... 😫

Pra eu não demorar pra te responder, você pode me mandar sua dúvida por texto, por favor? Assim eu já leio e te ajudo!

Fico no aguardo! 😘`;
                break;
              case 'document':
                aviso = `Oiê, tudo bem? 🥰 Sou a ${(config as any).botName || 'Bruna'}, consultora da ${(config as any).companyName || 'Saviora'}.💖
Recebi seu arquivo! 📄 Sabe o que acontece? Eu tô conversando pelo celular e não consigo abrir documentos por aqui... 😕

Você consegue me mandar sua dúvida por texto, por favor? Assim eu já vejo e te respondo rapidinho!

Fico no aguardo! 😘`;
                break;
              default:
                aviso = `Oiê, tudo bem? 🥰 Sou a ${(config as any).botName || 'Bruna'}, consultora da ${(config as any).companyName || 'Saviora'}.💖
🙈 Sabe o que acontece? Acho que o que você mandou não carregou direito pra mim, não apareceu nada aqui... 😅

Você pode me mandar sua dúvida por texto, por favor? Assim eu consigo te ajudar direitinho!

Fico no aguardo! 😘`
            }

            // Marca como lida e envia resposta
            
            await sendTextMessage(from, aviso);

            // Salva no histórico
            await saveMessage(conversationId, 'model', { type: 'text', text: aviso });

            // Entra no fluxo genérico
            // userMessageText = "fluxo generico";
            console.log(`[${tenantId}] Mídia (${message.type}) tratada - redirecionando para fluxo genérico.`);
          }

          // 2. Determina o tipo de mensagem e extrai o conteúdo relevante
          // Também captura informações do contato (nome, foto de perfil etc.)
          const contact = change.value.contacts?.[0];
          const profile = contact?.profile || {};
          const contactName = profile.name || from;
          const profilePic = contact?.profile_pic_url || null;

          console.log(`[${tenantId}] Contato identificado: ${contactName} (${from})`);

          
          //  Atualiza nome e foto SEM interferir na lógica de novo usuário
          try {
            const db = admin.firestore();
            const convRef = db.collection('conversations').doc(conversationId);
            const convSnap = await convRef.get();

            const existingData = convSnap.exists ? convSnap.data() : null;
            const alreadyHasName = existingData?.userName;

            // Só atualiza se a conversa já existia ou se o nome está vazio
            if (existingData && !alreadyHasName) {
              await updateConversationState(conversationId, {
                userId: from,
                userName: contactName,
                profilePic: profilePic,
                lastMessageAt: admin.firestore.Timestamp.fromDate(new Date()),
              });
              console.log(`[${tenantId}] Nome e foto adicionados à conversa existente: ${contactName}`);
            } else if (existingData) {
              // Atualiza apenas a foto e o último contato
              await updateConversationState(conversationId, {
                profilePic: profilePic,
                lastMessageAt: admin.firestore.Timestamp.fromDate(new Date()),
              });
            }

          } catch (error) {
            console.warn(`[${tenantId}] Falha ao atualizar dados do contato:`, error);
          }



          if (message.type === 'text') {
            userMessageText = message.text.body;
            console.log(`[${tenantId}] Mensagem de texto recebida de ${contactName}: "${userMessageText}"`);

            userMessage = {
              type: 'text',
              text: userMessageText
            };

            // ================================
            // 🔹 3. NOVO TRATAMENTO DE ÁUDIO
            // ================================
          } else if (message.type === 'audio') {
            console.log(`[${tenantId}] Áudio recebido de ${contactName}. Iniciando processamento...`);
            const mediaId = message.audio.id;
            let publicUrl = '';
            let mimeType = 'audio/ogg'; // Padrão do WhatsApp
            let base64Data = '';

            try {
              // 1. Obter URL e MimeType
              const mediaInfo = await getMediaUrl(mediaId);
              mimeType = mediaInfo.mimeType;

              // 2. Baixar o áudio
              const audioBuffer = await downloadMedia(mediaInfo.url);
              base64Data = audioBuffer.toString('base64'); // Para o Gemini

              // 3. Fazer upload para  (para o painel)
              // Cria um "mock" do objeto 'file' que o storage.service espera
              const mockFile: Express.Multer.File = {
                fieldname: 'audio',
                originalname: `${mediaId}.ogg`,
                encoding: '7bit',
                mimetype: mimeType,
                size: audioBuffer.length,
                buffer: audioBuffer,
                // Propriedades 'stream', 'destination', 'filename', 'path' não são necessárias
              } as Express.Multer.File;

              publicUrl = await uploadFileToHostGator(mockFile);
              console.log(`[${tenantId}] Áudio salvo em ${publicUrl}`);

            } catch (uploadError) {
              console.error(`[${tenantId}] Falha ao processar áudio:`, uploadError);
              // Se falhar, armazenamos o erro, mas o Gemini não receberá o áudio
              base64Data = '';
              publicUrl = 'falha_no_upload';
            }

            // 4. Monta o objeto MessagePart
            userMessage = {
              type: 'audio',
              text: '[Áudio do usuário]', // Texto alternativo para o histórico
              mediaUrl: publicUrl,
              mimeType: mimeType,
              rawData: base64Data // O Base64 para o Gemini
            };

          } else if (message.type === 'interactive' && message.interactive?.type === 'list_reply') {
            userMessageText = message.interactive.list_reply.title; // Título do item clicado
            userMessage = { type: 'text', text: userMessageText }; // Trata como texto
            const selectedProductId = message.interactive.list_reply.id; // ID que definimos (ex: "product_visage_dor")

            // Extrai o ID real do produto do ID do item da lista
            const productId = selectedProductId.startsWith('product_')
              ? selectedProductId.substring(8)
              : selectedProductId;

            console.log(`[${tenantId}] Usuário ${from} selecionou produto via lista: ${userMessageText} (ID: ${productId})`);

            // ATUALIZA O ESTADO IMEDIATAMENTE NO FIREBASE
            await updateConversationState(conversationId, {
              currentProductId: productId,
              status: 'IN_FUNNEL', // Muda o status para indicar que o funil deve começar
              currentStep: 0 // Reseta o step para garantir início do funil
            });
            triggerFunnelNow = true; // Sinaliza para processMessage iniciar o funil

          } else if (message.type === 'interactive' && message.interactive?.type === 'button_reply') {
            userMessageText = message.interactive.button_reply.title; // Texto do botão clicado
            const selectedButtonId = message.interactive.button_reply.id; // ID do botão
            userMessage = { type: 'text', text: userMessageText }; // Trata como texto
            console.log(`[${tenantId}] Usuário ${from} clicou no botão: ${userMessageText} (ID: ${selectedButtonId})`);
            // Adicione lógica aqui se precisar tratar cliques em botões específicos
          }
          // Adicione 'else if' para outros tipos (imagem, áudio, etc.) se necessário

          // 3. Roteia para a lógica principal do bot se houver texto ou se for para iniciar o funil
          if (userMessage || triggerFunnelNow) {
            // Se for um funil (clique em lista), o userMessage pode ser nulo, mas o texto padrão é usado
            const messageToSend = userMessage || { type: 'text', text: 'Opção selecionada' };
            console.log(`[${tenantId}] Roteando para processMessage (triggerFunnelNow=${triggerFunnelNow})...`);
            processMessage(
              tenantId,
              from,
              conversationId,
              messageToSend,
              triggerFunnelNow
            );
          } else {
            console.log(`[${tenantId}] Recebido tipo de mensagem não tratado ou sem texto: ${message.type}`);
          }


        } else {
          console.error(`ERRO CRÍTICO: Mensagem recebida para um Phone Number ID (${phoneNumberId}) não registrado na coleção 'whatsapp_numbers' do Firebase.`);
          // Considerar notificar um administrador ou tratar este caso
        }
      } else {
        console.log("Recebido evento não relacionado a mensagens:", change.field);
      }
    } catch (error) {
      console.error("❌ Erro grave ao processar o webhook:", error);
    }
  }

  // Responde 200 OK imediatamente para a Meta, independentemente do sucesso do processamento.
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


 // Função para lidar com a atualização de tags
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