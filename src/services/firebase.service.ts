import admin from 'firebase-admin';

// =======================================================
// INTERFACES (Definições de Tipos)
// =======================================================
export interface HistoryMessage {
    role: 'user' | 'model';
    parts: { text: string }[];
    timestamp: Date;
}

export interface ConversationState {
    currentProductId: string | null;
    currentStep: number;
    userName: string | null;
    status:  'AWAITING_NAME' | 'SELECTING_PRODUCT' | 'IN_FUNNEL' | 'WAITING_GEMINI' | 'COMPLETED';
    history: HistoryMessage[];
    lastContact: admin.firestore.Timestamp;
}

// =======================================================
// INICIALIZAÇÃO DO FIREBASE
// =======================================================
function initializeFirebase() {
    try {
        const serviceAccount = require('../../firebase-credentials.json');
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
        console.log('✅ Conectado ao Firebase Firestore!');
    } catch (error) {
        console.error("Erro ao inicializar o Firebase. Verifique se o arquivo 'firebase-credentials.json' existe na raiz do projeto.", error);
        process.exit(1); // Encerra a aplicação se não conseguir conectar ao Firebase
    }
}

initializeFirebase();
const db = admin.firestore();

// =======================================================
// FUNÇÕES EXPORTADAS
// =======================================================

export async function getConversationState(userId: string): Promise<ConversationState | null> {
    const doc = await db.collection('conversations').doc(userId).get();
    if (!doc.exists) {
        return null;
    }
    const data = doc.data();
    if (data?.history) {
        data.history = data.history.map((msg: any) => ({
            ...msg,
            timestamp: msg.timestamp.toDate(),
        }));
    }
    return data as ConversationState;
}

export async function createConversationState(userId: string, data: Partial<Omit<ConversationState, 'history' | 'lastContact'>>): Promise<void> {
    const initialState = {
        currentProductId: null,
        currentStep: 0,
        userName: null,
        status: 'IN_FUNNEL',
        ...data,
        history: [],
        lastContact: admin.firestore.FieldValue.serverTimestamp(),
    };
    await db.collection('conversations').doc(userId).set(initialState);
}

export async function updateConversationState(userId: string, data: Partial<ConversationState>): Promise<void> {
    await db.collection('conversations').doc(userId).update(data);
}

export async function saveMessage(userId: string, role: 'user' | 'model', text: string): Promise<void> {
    const conversationRef = db.collection('conversations').doc(userId);
    const newMessage = {
        role,
        parts: [{ text }],
        timestamp: new Date()
    };
    await conversationRef.update({
        history: admin.firestore.FieldValue.arrayUnion(newMessage),
        lastContact: admin.firestore.FieldValue.serverTimestamp()
    });
}

export async function deleteConversation(userId: string): Promise<void> {
    await db.collection('conversations').doc(userId).delete();
}

export async function getLastContact(userId: string): Promise<Date | null> {
    const doc = await db.collection('conversations').doc(userId).get();
    if (!doc.exists) return null;
    const data = doc.data();
    return data?.lastContact ? data.lastContact.toDate() : null;
}

export async function getAllProducts(): Promise<any[]> {
    const snapshot = await db.collection('products').get();
    if (snapshot.empty) {
        console.log('Nenhum produto encontrado.');
        return [];
    }
    const productsList: any[] = [];
    snapshot.forEach(doc => {
        productsList.push({ id: doc.id, ...doc.data() });
    });
    return productsList;
}