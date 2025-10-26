import admin from 'firebase-admin';

// =======================================================
// INTERFACES (Definições de Tipos)
// =======================================================

export interface MessagePart {
  type: 'text' | 'image' | 'document' | 'audio' | 'video';
  text: string;
  mediaUrl?: string;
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
  await db.collection('conversations').doc(conversationId).update({
    ...data,
    lastContact: admin.firestore.FieldValue.serverTimestamp()
  });
}

/**
 * Salva uma nova mensagem no histórico de uma conversa.
 */
export async function saveMessage(conversationId: string, role: 'user' | 'model', messagePayload: MessagePart): Promise<void> {
  const conversationRef = db.collection('conversations').doc(conversationId);
  const now = admin.firestore.Timestamp.now();

  const newMessage = {
    role,
    parts: [messagePayload],
    timestamp: now
  };

  await conversationRef.update({
    history: admin.firestore.FieldValue.arrayUnion(newMessage),
    lastContact: now
  });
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
