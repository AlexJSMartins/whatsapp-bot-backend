import type { AnyMessageContent, WAMessage, WASocket } from '@whiskeysockets/baileys';
import { getGeminiResponse } from '../services/gemini.service';
import {
    getAllProducts,
    saveMessage,
    getConversationState,
    createConversationState,
    updateConversationState,
    HistoryMessage,
} from '../services/firebase.service';

// --- FUNÇÕES AUXILIARES ---

function findProductByKeywords(message: string, products: any[]): any | null {
    const messageLower = message.toLowerCase();
    for (const product of products) {
        if (product.keywords && product.keywords.some((keyword: string) => messageLower.includes(keyword.toLowerCase()))) {
            return product;
        }
    }
    return null;
}

async function sendProductCatalog(sock: WASocket, userId: string, products: any[], introduction: string): Promise<void> {
    let catalog = `${introduction}\n\n`;
    products.forEach((p: any) => {
        catalog += `*${p.name}*\n_${p.description}_\n\n`;
    });
    catalog += 'Sobre qual deles você gostaria de saber mais?';
    await sock.sendMessage(userId, { text: catalog });
    await saveMessage(userId, 'model', catalog);
}

// Função genérica que executa qualquer sequência de passos de um funil
async function executeFunnel(sock: WASocket, userId: string, steps: any[]): Promise<void> {
    if (!steps || steps.length === 0) {
        console.log(`Funil vazio ou não encontrado.`);
        return;
    }
    const stepsToExecute = steps.sort((a: any, b: any) => a.step - b.step);

    for (const step of stepsToExecute) {
        let messageToSend: AnyMessageContent;
        let presenceUpdate: 'composing' | 'recording' = 'composing';
        let contentToSave: string;
        
        if (step.type === 'audio' && step.audio_url) {
            presenceUpdate = 'recording';
            messageToSend = { audio: { url: step.audio_url }, mimetype: 'audio/mp4' };
            contentToSave = step.text_fallback || `[Áudio enviado]`;
        } else if (step.type === 'image') {
            messageToSend = { image: { url: step.content }, caption: step.caption || '' };
            contentToSave = `[Imagem enviada] ${step.caption || ''}`;
        } else if (step.type === 'document') {
            messageToSend = { document: { url: step.content }, mimetype: 'application/pdf', fileName: step.fileName || 'Documento.pdf' };
            contentToSave = `[Documento enviado: ${step.fileName}]`;
        } else {
            const content = step.text_fallback || step.content;
            if (!content) { console.log(`Passo ${step.step} sem conteúdo. Pulando.`); continue; }
            messageToSend = { text: content };
            contentToSave = content;
        }

        await sock.sendPresenceUpdate(presenceUpdate, userId);
        await new Promise(resolve => setTimeout(resolve, step.delayBefore || 1500));
        await sock.sendMessage(userId, messageToSend);
        await saveMessage(userId, 'model', contentToSave);
        await updateConversationState(userId, { currentStep: step.step });
        await new Promise(resolve => setTimeout(resolve, step.delayAfter || 1000));
    }
}

// --- FUNÇÃO PRINCIPAL DE CONTROLE ---

export async function handleMessageUpsert(sock: WASocket, m: { messages: WAMessage[] }) {
    const msg = m.messages[0];
    if (!msg || !msg.message || msg.key.fromMe || !msg.key.remoteJid) return;

    const userId = msg.key.remoteJid;
    const userMessageText = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    if (!userMessageText.trim()) return;

    try {
        const conversationState = await getConversationState(userId);
        const allProducts = await getAllProducts();

        if (!conversationState) {
            // LÓGICA PARA NOVOS USUÁRIOS
            console.log(`Novo usuário/conversa: ${userId}`);
            const matchedProduct = findProductByKeywords(userMessageText, allProducts);
            await createConversationState(userId, {
                status: 'IN_FUNNEL',
                currentStep: 1,
                currentProductId: matchedProduct ? matchedProduct.id : null
            });
            await saveMessage(userId, 'user', userMessageText);
            if (matchedProduct) {
                const welcomeText = `Olá! Vi que você tem interesse no ${matchedProduct.name}. 😊 Sou a ANA, sua consultora virtual. Para começarmos, como posso te chamar?`;
                await sock.sendMessage(userId, { text: welcomeText });
                await saveMessage(userId, 'model', welcomeText);
            } else {
                let genericWelcome = `Olá! Seja bem-vindo(a). Sou a ANA, assistente virtual.\n\nTrabalho com os melhores produtos do mercado para saúde e bem-estar. Como posso te chamar?`;
                await sock.sendMessage(userId, { text: genericWelcome });
                await saveMessage(userId, 'model', genericWelcome);
            }
        } else {
            // LÓGICA PARA USUÁRIOS EXISTENTES
            await saveMessage(userId, 'user', userMessageText);
            console.log(`Usuário ${userId} já em conversa. Status: ${conversationState.status}, Step: ${conversationState.currentStep}`);

            if (conversationState.status === 'IN_FUNNEL') {
                // Usuário está no funil GENÉRICO e respondeu o nome
                if (conversationState.currentProductId === null && conversationState.currentStep === 1) {
                    const words = userMessageText.split(' ');
                    const userName = words[words.length - 1];
                    await updateConversationState(userId, { userName: userName || null });
                    await sendProductCatalog(sock, userId, allProducts, `Prazer, ${userName}! 😊 // Aqui estão os produtos que oferecemos:`);
                    await updateConversationState(userId, { currentStep: 2 });
                // Usuário está no funil GENÉRICO e está escolhendo um produto
                } else if (conversationState.currentProductId === null && conversationState.currentStep === 2) {
                    const matchedProduct = findProductByKeywords(userMessageText, allProducts);
                    if (matchedProduct) {
                        await updateConversationState(userId, { currentProductId: matchedProduct.id, currentStep: 1 });
                        const responseText = `Ótima escolha! O ${matchedProduct.name} é fantástico. Vou te passar as primeiras informações.`;
                        await sock.sendMessage(userId, { text: responseText });
                        await saveMessage(userId, 'model', responseText);
                        await executeFunnel(sock, userId, matchedProduct.salesFunnel);
                        await updateConversationState(userId, { status: 'WAITING_GEMINI' });
                    } else {
                        const responseText = `Desculpe, não consegui identificar o produto. Pode tentar digitar o nome novamente?`;
                        await sock.sendMessage(userId, { text: responseText });
                        await saveMessage(userId, 'model', responseText);
                    }
                // Usuário está no funil ESPECÍFICO e respondeu o nome
                } else if (conversationState.currentProductId !== null && conversationState.currentStep === 1) {
                    const words = userMessageText.split(' ');
                    const userName = words[words.length - 1];
                    await updateConversationState(userId, { userName: userName || null });
                    const productInConversation = allProducts.find((p: any) => p.id === conversationState.currentProductId);
                    if (productInConversation) {
                        const responseText = `Ok, ${userName}! Vamos continuar falando sobre o ${productInConversation.name}.`;
                        await sock.sendMessage(userId, { text: responseText });
                        await saveMessage(userId, 'model', responseText);
                        await executeFunnel(sock, userId, productInConversation.salesFunnel);
                        await updateConversationState(userId, { status: 'WAITING_GEMINI' });
                    }
                }
            } else if (conversationState.status === 'WAITING_GEMINI') {
                console.log('Status é WAITING_GEMINI. Analisando mensagem...');
                const userMessageLower = userMessageText.toLowerCase();
                const product = allProducts.find((p: any) => p.id === conversationState.currentProductId);
                if (!product) throw new Error(`Produto não encontrado.`);

                let actionTaken = false;

                if (product.triggeredFunnels) {
                    for (const trigger of product.triggeredFunnels) {
                        if (trigger.trigger_keywords.some((keyword: string) => userMessageLower.includes(keyword))) {
                            console.log(`Gatilho dinâmico acionado: ${trigger.trigger_keywords.join(', ')}`);
                            actionTaken = true;
                            await executeFunnel(sock, userId, trigger.funnel);
                            break;
                        }
                    }
                }
                
                if (!actionTaken) {
                    console.log('Nenhum gatilho encontrado. Acionando a IA...');
                    const history = conversationState.history || [];
                    const historyForGemini = history.map((item: HistoryMessage) => ({
                        role: item.role,
                        parts: item.parts.map((part) => ({ text: part.text }))
                    }));
                    const botResponseText = await getGeminiResponse(historyForGemini, userMessageText, product, conversationState.userName);
                    
                    console.log(`🧠 Resposta do Gemini: ${botResponseText}`);
                    await sock.sendPresenceUpdate('composing', userId);
                    await new Promise(resolve => setTimeout(resolve, 2000));
                    await sock.sendMessage(userId, { text: botResponseText });
                    await saveMessage(userId, 'model', botResponseText);
                }
            }
        }
    } catch (error) {
        console.error('❌ Erro no fluxo principal:', error);
        await sock.sendMessage(userId, { text: 'Desculpe, estou com um problema técnico. Tente novamente mais tarde.' });
    }
}