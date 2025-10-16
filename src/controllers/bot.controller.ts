import { getGeminiResponse } from '../services/gemini.service';
import {
    getAllProducts,
    saveMessage,
    getConversationState,
    createConversationState,
    updateConversationState,
    HistoryMessage,
    MessagePart
} from '../services/firebase.service';
import {
    sendTextMessage,
    sendImageMessage,
    sendAudioMessage,
    sendDocumentMessage,
} from '../services/whatsapp.service';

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

async function sendProductCatalog(userId: string, products: any[], introduction: string): Promise<void> {
    let catalog = `${introduction}\n\n`;
    products.forEach((p: any) => {
        catalog += `*${p.name}*\n_${p.description}_\n\n`;
    });
    catalog += 'Sobre qual deles você gostaria de saber mais?';
    await sendTextMessage(userId, catalog);
    await saveMessage(userId, 'model', { type: 'text', text: catalog });
}

async function executeFunnel(userId: string, steps: any[]): Promise<void> {
    if (!steps || steps.length === 0) return;
    const stepsToExecute = steps.sort((a: any, b: any) => a.step - b.step);

    for (const step of stepsToExecute) {
        await new Promise(resolve => setTimeout(resolve, step.delayBefore || 1500));
        let messagePayload: MessagePart;

        if (step.type === 'audio' && step.audio_url) {
            await sendAudioMessage(userId, step.audio_url);
            messagePayload = { type: 'audio', text: `[Áudio]`, mediaUrl: step.audio_url };
        } else if (step.type === 'image') {
            await sendImageMessage(userId, step.content, step.caption || '');
            messagePayload = { type: 'image', text: step.caption || `[Imagem]`, mediaUrl: step.content };
        } else if (step.type === 'document') {
            await sendDocumentMessage(userId, step.content, step.fileName || 'Documento.pdf');
            messagePayload = { type: 'document', text: step.fileName || `[Documento]`, mediaUrl: step.content };
        } else {
            const content = step.text_fallback || step.content;
            if (!content) continue;
            await sendTextMessage(userId, content);
            messagePayload = { type: 'text', text: content };
        }
        await saveMessage(userId, 'model', messagePayload);
        await updateConversationState(userId, { currentStep: step.step });
        await new Promise(resolve => setTimeout(resolve, step.delayAfter || 1000));
    }
}

// --- FUNÇÃO PRINCIPAL DE CONTROLE ---

export async function processMessage(userId: string, userMessageText: string) {
    try {
        const conversationState = await getConversationState(userId);
        const allProducts = await getAllProducts();

        if (conversationState?.botStatus === 'PAUSED') {
            console.log(`Bot está PAUSADO para ${userId}. Ignorando mensagem.`);
            // Apenas salva a mensagem do usuário e não faz mais nada
            await saveMessage(userId, 'user', { type: 'text', text: userMessageText });
            return; // Para a execução aqui
        }

        if (!conversationState) {
            console.log(`Novo usuário/conversa: ${userId}`);
            const matchedProduct = findProductByKeywords(userMessageText, allProducts);

            await createConversationState(userId, {
                status: 'AWAITING_NAME',
                currentProductId: matchedProduct ? matchedProduct.id : null
            });

            await saveMessage(userId, 'user', { type: 'text', text: userMessageText });

            if (matchedProduct) {
                const welcomeText = `Olá! Vi que você tem interesse no *${matchedProduct.name}*. 😊 Sou a ANA, sua consultora virtual. Para começarmos, como posso te chamar?`;
                await sendTextMessage(userId, welcomeText);
                await saveMessage(userId, 'model', { type: 'text', text: welcomeText });
            } else {
                let genericWelcome = `Olá! Seja bem-vindo(a). Sou a ANA, assistente virtual.\n\nTrabalho com os melhores produtos para saúde e bem-estar. Como posso te chamar?`;
                await sendTextMessage(userId, genericWelcome);
                await saveMessage(userId, 'model', { type: 'text', text: genericWelcome });
            }
        } else {
            await saveMessage(userId, 'user', { type: 'text', text: userMessageText });
            console.log(`Usuário ${userId} em conversa. Status: ${conversationState.status}`);

            switch (conversationState.status) {
                case 'AWAITING_NAME':
                    const userName = userMessageText.trim().split(' ')[0];
                    if (conversationState.currentProductId) {
                        const product = allProducts.find(p => p.id === conversationState.currentProductId)!;
                        await updateConversationState(userId, { userName, status: 'IN_FUNNEL' });
                        const responseText = `Ok, ${userName}! Vamos continuar falando sobre o *${product.name}*.`;
                        await sendTextMessage(userId, responseText);
                        await saveMessage(userId, 'model', { type: 'text', text: responseText });
                        await executeFunnel(userId, product.salesFunnel);
                        await updateConversationState(userId, { status: 'WAITING_GEMINI' });
                    } else {
                        await updateConversationState(userId, { userName, status: 'SELECTING_PRODUCT' });
                        await sendProductCatalog(userId, allProducts, `Prazer, ${userName}! 😊 Estes são os produtos que oferecemos:`);
                    }
                    break;

                case 'SELECTING_PRODUCT':
                    const matchedProduct = findProductByKeywords(userMessageText, allProducts);
                    if (matchedProduct) {
                        await updateConversationState(userId, { currentProductId: matchedProduct.id, status: 'IN_FUNNEL' });
                        const responseText = `Ótima escolha! O *${matchedProduct.name}* é fantástico. Vou te passar as primeiras informações.`;
                        await sendTextMessage(userId, responseText);
                        await saveMessage(userId, 'model', { type: 'text', text: responseText });
                        await executeFunnel(userId, matchedProduct.salesFunnel);
                        await updateConversationState(userId, { status: 'WAITING_GEMINI' });
                    } else {
                        const responseText = `Desculpe, não consegui identificar o produto. Pode tentar digitar o nome novamente?`;
                        await sendTextMessage(userId, responseText);
                        await saveMessage(userId, 'model', { type: 'text', text: responseText });
                    }
                    break;

                case 'WAITING_GEMINI':
                case 'IN_FUNNEL':
                    const product = allProducts.find(p => p.id === conversationState.currentProductId);
                    if (!product) throw new Error(`Produto não encontrado.`);

                    let actionTaken = false;
                    if (product.triggeredFunnels) {
                        for (const trigger of product.triggeredFunnels) {
                            if (trigger.trigger_keywords.some((kw: string) => userMessageText.toLowerCase().includes(kw))) {
                                actionTaken = true;
                                await executeFunnel(userId, trigger.funnel);
                                await updateConversationState(userId, { status: 'WAITING_GEMINI' });
                                break;
                            }
                        }
                    }

                    if (!actionTaken) {
                        console.log('Nenhum gatilho encontrado. Acionando a IA...');
                        const historyForGemini = conversationState.history
                            .map(item => ({
                                role: item.role,
                                parts: item.parts
                                    ?.filter(part => part && part.text) // 1. Filtra partes inválidas
                                    .map(part => ({ text: part.text })) // 2. Transforma para o formato { text: '...' }
                            }))
                            .filter(item => item.parts && item.parts.length > 0); // 3. Remove mensagens que ficaram sem partes
                        
                        const botResponseText = await getGeminiResponse(historyForGemini, userMessageText, product, conversationState.userName);
                        
                        await sendTextMessage(userId, botResponseText);
                        await saveMessage(userId, 'model', { type: 'text', text: botResponseText });
                    }
                    break;

                default:
                    const defaultResponse = "Não entendi, pode repetir?";
                    await sendTextMessage(userId, defaultResponse);
                    await saveMessage(userId, 'model', { type: 'text', text: defaultResponse });
                    break;
            }
        }
    } catch (error) {
        console.error('❌ Erro CRÍTICO no fluxo principal do bot:', error);
        await sendTextMessage(userId, 'Desculpe, ocorreu um erro inesperado no meu sistema.');
    }
}