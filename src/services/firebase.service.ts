import admin from 'firebase-admin';

// =======================================================
// INTERFACES (Definições de Tipos)
// =======================================================

export interface MessagePart {
  type: 'text' | 'image' | 'document' | 'audio';
  text: string;
  mediaUrl?: string;
}

export interface HistoryMessage {
  role: 'user' | 'model';
  parts: MessagePart[];
  timestamp: admin.firestore.Timestamp;
}

export interface ConversationState {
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

export async function getConversationState(userId: string): Promise<ConversationState | null> {
    const doc = await db.collection('conversations').doc(userId).get();
    if (!doc.exists) {
        return null;
    }
    return doc.data() as ConversationState;
}

export async function createConversationState(userId: string, data: Partial<ConversationState>): Promise<void> {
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
    await db.collection('conversations').doc(userId).set(initialState);
}

export async function updateConversationState(userId: string, data: Partial<ConversationState>): Promise<void> {
    await db.collection('conversations').doc(userId).update({
      ...data,
      lastContact: admin.firestore.FieldValue.serverTimestamp()
    });
}

export async function saveMessage(userId: string, role: 'user' | 'model', messagePayload: MessagePart): Promise<void> {
  const conversationRef = db.collection('conversations').doc(userId);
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

export async function getAllProducts(): Promise<any[]> {
    const snapshot = await db.collection('products').get();
    if (snapshot.empty) return [];
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}