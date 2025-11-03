// src/services/firebase.service.ts

import admin from 'firebase-admin';


// =======================================================
// INTERFACES (Definições de Tipos)
// =======================================================

export interface MessagePart {
  type: 'text' | 'image' | 'document' | 'audio' | 'video';
  text: string;
  mediaUrl?: string; // URL pública (para o painel)
  mimeType?: string; // (Ex: 'audio/ogg')
  rawData?: string;  // Base64 do arquivo (para enviar ao Gemini)
  raw?: any;
  timestamp?: string;
  status?: 'pending' | 'sent' | 'delivered' | 'failed';
}

export interface HistoryMessage {
  role: 'user' | 'model';
  parts: MessagePart[];
  timestamp: admin.firestore.Timestamp;
}

export interface ConversationState {
  tenantId?: string; // Para identificar a qual inquilino a conversa pertence
  currentProductId: string | null;
  currentStep: number;
  userName: string | null;
  userId?: string;
  profilePic?: string | null;
  lastUserMessage?: string;
  lastMessageAt?: admin.firestore.Timestamp;
  mainFunnelExecuted?: boolean;
  
  status: 'AWAITING_NAME' | 'SELECTING_PRODUCT' | 'IN_FUNNEL' | 'WAITING_GEMINI' | 'COMPLETED';
  history: HistoryMessage[];
  botStatus?: 'ACTIVE' | 'PAUSED';
  lastContact: admin.firestore.Timestamp;
}

// =======================================================
// INICIALIZAÇÃO DO FIREBASE
// =======================================================

function initializeFirebase() {
  try {
    const serviceAccount = require('../../firebase-credentials.json');
    if (admin.apps.length === 0) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
    }
    console.log('✅ Conectado ao Firebase Firestore!');
  } catch (error) {
    console.error("Erro ao inicializar o Firebase.", error);
    process.exit(1);
  }
}

initializeFirebase();
const db = admin.firestore();

// =======================================================
// FUNÇÕES DE MANIPULAÇÃO DE DADOS
// =======================================================

/**
 * Busca o estado de uma conversa específica usando o ID composto (tenantId_userId).
 */
export async function getConversationState(conversationId: string): Promise<ConversationState | null> {
  const doc = await db.collection('conversations').doc(conversationId).get();
  if (!doc.exists) {
    return null;
  }
  return doc.data() as ConversationState;
}

/**
 * Cria um novo documento de conversa com um estado inicial.
 */
export async function createConversationState(conversationId: string, data: Partial<ConversationState>): Promise<void> {
  const initialState = {
    currentProductId: null,
    currentStep: 1,
    userName: null,
    status: 'AWAITING_NAME',
    history: [],
    botStatus: 'ACTIVE',
    ...data,
    lastContact: admin.firestore.FieldValue.serverTimestamp(),
  };
  await db.collection('conversations').doc(conversationId).set(initialState);
}

/**
 * Atualiza o estado de uma conversa existente.
 * 
 */
export async function updateConversationState(conversationId: string, data: Partial<ConversationState>): Promise<void> {
  
  await db.collection('conversations').doc(conversationId).set({
    ...data,
    lastContact: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
}

/**
 * Salva uma nova mensagem no histórico de uma conversa.
 */
export async function saveMessage(conversationId: string, role: 'user' | 'model', messagePayload: MessagePart): Promise<void> {
  const conversationRef = db.collection('conversations').doc(conversationId);
  const now = admin.firestore.Timestamp.now();

  // Garante que o histórico existe
  const docSnap = await conversationRef.get();
  const existingData = docSnap.exists ? docSnap.data() || {} : {};
  const history = existingData.history || [];

  const newMessage = {
    role,
    parts: [
      {
        ...messagePayload,
        status: messagePayload.status || 'sent',
      }
    ],
    timestamp: now
  };

  history.push(newMessage);

  await conversationRef.set({
    ...existingData,
    history,
    lastContact: now
  }, { merge: true });
// Se for mensagem do usuário, também atualiza o 'lastUserMessage' para o preview
  if (role === 'user' && messagePayload.type === 'text') {
    await conversationRef.update({
      lastUserMessage: messagePayload.text,
      lastMessageAt: now // Garante a ordenação no painel
    });
  } else if (role === 'user') {
    // Se for mídia
    await conversationRef.update({
      lastUserMessage: `[${messagePayload.type}]`,
      lastMessageAt: now
    });
  }
}


/**
 * Busca todos os produtos de um inquilino (tenant) específico.
 */
export async function getProductsForTenant(tenantId: string): Promise<any[]> {
  const snapshot = await db.collection('tenants').doc(tenantId).collection('products').get();
  if (snapshot.empty) {
    console.warn(`Nenhum produto encontrado para o inquilino: ${tenantId}`);
    return [];
  }
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getTenantConfig(tenantId: string): Promise<any> {
  const doc = await db.collection('tenants').doc(tenantId).get();
  if (!doc.exists) {
    throw new Error(`Configuração do inquilino não encontrada para o ID: ${tenantId}`);
  }
  return doc.data();
}

/**
 * Busca o ID do inquilino (tenantId) associado a um Phone Number ID específico.
 * Consulta a coleção 'whatsapp_numbers'.
 */
export async function getTenantIdByPhoneNumberId(phoneNumberId: string): Promise<string | null> {
  const docRef = db.collection('whatsapp_numbers').doc(phoneNumberId);
  const docSnap = await docRef.get();

  if (docSnap.exists) {
    return docSnap.data()?.tenantId || null;
  } else {
    console.warn(`Nenhum inquilino encontrado para o Phone Number ID: ${phoneNumberId}`);
    return null;
  }
}


/**
 * Adiciona uma tag a um documento de conversa.
 * Usa arrayUnion para evitar duplicatas.
 */
export async function addTagToConversation(conversationId: string, tag: string): Promise<void> {
  const conversationRef = db.collection('conversations').doc(conversationId);
  await conversationRef.update({
    tags: admin.firestore.FieldValue.arrayUnion(tag.trim())
  });
}

/**
 * Remove uma tag de um documento de conversa.
 */
export async function removeTagFromConversation(conversationId: string, tag: string): Promise<void> {
  const conversationRef = db.collection('conversations').doc(conversationId);
  await conversationRef.update({
    tags: admin.firestore.FieldValue.arrayRemove(tag)
  });
}


// agora atualiza o status dentro do array "history" da collection "conversations"
export async function updateMessageStatus(conversationId: string, messageText: string, newStatus: string): Promise<void> {
  const ref = db.collection('conversations').doc(conversationId);
  const doc = await ref.get();
  if (!doc.exists) {
    console.warn(`⚠️ Conversa ${conversationId} não encontrada ao tentar atualizar status.`);
    return;
  }

  const data = doc.data() || {};
  const history = data.history || [];

  // Encontra e atualiza a mensagem que bate com o texto informado
  const updatedHistory = history.map((msg: any) => {
    if (msg.parts && msg.parts[0]?.text === messageText && msg.role === 'user') {
      msg.parts[0].status = newStatus;
    }
    return msg;
  });

  await ref.update({ history: updatedHistory });
  console.log(`✅ Status da mensagem "${messageText}" atualizado para "${newStatus}" em ${conversationId}`);
}


// =======================================================
// FUNÇÕES DE IDEMPOTÊNCIA (ANTI-DUPLICAÇÃO)
// =======================================================

/**
 * Verifica se um ID de mensagem (wamid) já foi processado.
 * Otimizado para verificar apenas a existência do documento.
 * @param wamid O ID da mensagem do WhatsApp (message.id).
 * @returns true se já foi processado, false caso contrário.
 */
export async function isMessageProcessed(wamid: string): Promise<boolean> {
  if (!wamid) return false; // Se não houver wamid, não foi processado
  const docRef = db.collection('processed_messages').doc(wamid);
  const docSnap = await docRef.get();
  return docSnap.exists;
}

/**
 * Marca um ID de mensagem (wamid) como processado no banco.
 * Cria um documento com o ID da mensagem para consultas rápidas.
 * @param wamid O ID da mensagem do WhatsApp (message.id).
 */
export async function markMessageAsProcessed(wamid: string): Promise<void> {
  if (!wamid) return;
  const docRef = db.collection('processed_messages').doc(wamid);
  await docRef.set({
    processedAt: admin.firestore.FieldValue.serverTimestamp()
    // Você pode adicionar mais metadados aqui se quiser, ex: tenantId
  });
}