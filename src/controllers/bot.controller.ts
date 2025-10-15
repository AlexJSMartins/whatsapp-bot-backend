import { getGeminiResponse } from '../services/gemini.service';
import {
    getAllProducts,
    saveMessage,
    getConversationState,
    createConversationState,
    updateConversationState,
    HistoryMessage,
    ConversationState
} from '../services/firebase.service';
import {
    sendTextMessage,
    sendImageMessage,
    sendAudioMessage,
    sendDocumentMessage,
} from '../services/whatsapp.service';

// --- FUNÇÕES AUXILIARES (sem alterações) ---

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
    await saveMessage(userId, 'model', catalog);
}

async function executeFunnel(userId: string, steps: any[]): Promise<void> {
    if (!steps || steps.length === 0) {
        console.log(`Funil vazio ou não encontrado para ${userId}.`);
        return;
    }
    const stepsToExecute = steps.sort((a: any, b: any) => a.step - b.step);

    for (const step of stepsToExecute) {
        await new Promise(resolve => setTimeout(resolve, step.delayBefore || 1500));
        let contentToSave: string;

        if (step.type === 'audio' && step.audio_url) {
            await sendAudioMessage(userId, step.audio_url);
            contentToSave = step.text_fallback || `[Áudio enviado]`;
        } else if (step.type === 'image') {
            await sendImageMessage(userId, step.content, step.caption || '');
            contentToSave = `[Imagem enviada] ${step.caption || ''}`;
        } else if (step.type === 'document') {
            await sendDocumentMessage(userId, step.content, step.fileName || 'Documento.pdf');
            contentToSave = `[Documento enviado: ${step.fileName}]`;
        } else {
            const content = step.text_fallback || step.content;
            if (!content) { console.log(`Passo ${step.step} sem conteúdo. Pulando.`); continue; }
            await sendTextMessage(userId, content);
            contentToSave = content;
        }

        await saveMessage(userId, 'model', contentToSave);
        await updateConversationState(userId, { currentStep: step.step });
        await new Promise(resolve => setTimeout(resolve, step.delayAfter || 1000));
    }
}

// --- FUNÇÃO PRINCIPAL DE CONTROLE ---

export async function processMessage(userId: string, userMessageText: string) {
    try {
        const conversationState = await getConversationState(userId);
        const allProducts = await getAllProducts();

        if (!conversationState) {
            // === FLUXO DE NOVO USUÁRIO (CORRIGIDO) ===
            console.log(`Novo usuário/conversa: ${userId}`);
            const matchedProduct = findProductByKeywords(userMessageText, allProducts);

            // ✅ PASSO 1: CRIE o estado da conversa PRIMEIRO
            await createConversationState(userId, {
                status: 'AWAITING_NAME',
                currentStep: 1,
                currentProductId: matchedProduct ? matchedProduct.id : null
            });

            // ✅ PASSO 2: AGORA salve a primeira mensagem do usuário
            await saveMessage(userId, 'user', userMessageText);
            
            if (matchedProduct) {
                const welcomeText = `Olá! Vi que você tem interesse no *${matchedProduct.name}*. 😊 Sou a ANA, sua consultora virtual. Para começarmos, como posso te chamar?`;
                await sendTextMessage(userId, welcomeText);
                await saveMessage(userId, 'model', welcomeText);
            } else {
                let genericWelcome = `Olá! Seja bem-vindo(a). Sou a ANA, assistente virtual.\n\nTrabalho com os melhores produtos do mercado para saúde e bem-estar. Como posso te chamar?`;
                await sendTextMessage(userId, genericWelcome);
                await saveMessage(userId, 'model', genericWelcome);
            }
        } else {
             // === FLUXO DE USUÁRIO EXISTENTE (sem alterações) ===
            await saveMessage(userId, 'user', userMessageText);
            console.log(`Usuário ${userId} em conversa. Status: ${conversationState.status}, Step: ${conversationState.currentStep}`);

            switch (conversationState.status) {
                case 'AWAITING_NAME':
                    const userName = userMessageText.trim().split(' ')[0];
                    
                    if (conversationState.currentProductId) {
                        const product = allProducts.find(p => p.id === conversationState.currentProductId);
                        await updateConversationState(userId, { userName, status: 'IN_FUNNEL' });
                        const responseText = `Ok, ${userName}! Vamos continuar falando sobre o *${product.name}*.`;
                        await sendTextMessage(userId, responseText);
                        await saveMessage(userId, 'model', responseText);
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
                        await updateConversationState(userId, { currentProductId: matchedProduct.id, status: 'IN_FUNNEL', currentStep: 1 });
                        const responseText = `Ótima escolha! O *${matchedProduct.name}* é fantástico. Vou te passar as primeiras informações.`;
                        await sendTextMessage(userId, responseText);
                        await saveMessage(userId, 'model', responseText);
                        await executeFunnel(userId, matchedProduct.salesFunnel);
                        await updateConversationState(userId, { status: 'WAITING_GEMINI' });
                    } else {
                        const responseText = `Desculpe, não consegui identificar o produto. Pode tentar digitar o nome novamente ou escolher um da lista?`;
                        await sendTextMessage(userId, responseText);
                        await saveMessage(userId, 'model', responseText);
                    }
                    break;

                case 'WAITING_GEMINI':
                case 'IN_FUNNEL':
                    const product = allProducts.find(p => p.id === conversationState.currentProductId);
                    if (!product) throw new Error(`Produto ${conversationState.currentProductId} não encontrado para o usuário ${userId}.`);

                    let actionTaken = false;
                    if (product.triggeredFunnels) {
                        for (const trigger of product.triggeredFunnels) {
                            if (trigger.trigger_keywords.some((kw: string) => userMessageText.toLowerCase().includes(kw))) {
                                console.log(`Gatilho dinâmico acionado: ${trigger.trigger_keywords.join(', ')}`);
                                actionTaken = true;
                                await executeFunnel(userId, trigger.funnel);
                                await updateConversationState(userId, { status: 'WAITING_GEMINI' });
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
                        await sendTextMessage(userId, botResponseText);
                        await saveMessage(userId, 'model', botResponseText);
                    }
                    break;

                default:
                    console.log(`Status de conversa desconhecido: ${conversationState.status}`);
                    const defaultResponse = "Não entendi muito bem, poderia repetir?";
                    await sendTextMessage(userId, defaultResponse);
                    await saveMessage(userId, 'model', defaultResponse);
                    break;
            }
        }
    } catch (error) {
        console.error('❌ Erro CRÍTICO no fluxo principal do bot:', error);
        await sendTextMessage(userId, 'Desculpe, ocorreu um erro inesperado no meu sistema. Já estou trabalhando para resolver. Tente novamente mais tarde.');
    }
}