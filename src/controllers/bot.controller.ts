// src/controllers/bot.controller.ts 

import { getGeminiResponse } from '../services/gemini.service';
import {
    getProductsForTenant,
    saveMessage,
    getConversationState,
    createConversationState,
    updateConversationState,
    MessagePart,
    getTenantConfig,
    ConversationState,
    updateMessageStatus, // ✅ Importa o tipo 'ConversationState'
} from '../services/firebase.service';
import {
    sendTextMessage,
    sendImageMessage,
    sendAudioMessage,
    sendDocumentMessage,
    sendVideoMessage,
    sendListMessage,
    //sendPresenceUpdate // ✅ Importa o 'sendPresenceUpdate'
} from '../services/whatsapp.service';

// --- FUNÇÕES AUXILIARES ---

function findProductByKeywords(message: string, products: any[]): any | null {
    const messageLower = message.toLowerCase();
    for (const product of products) {
        if (product.keywords && Array.isArray(product.keywords) && product.keywords.some((keyword: string) => keyword && messageLower.includes(keyword.toLowerCase()))) {
            return product;
        }
    }
    return null;
}

// sendProductCatalog foi substituído pela lógica de sendListMessage

export async function executeFunnel(
    userId: string,
    conversationId: string,
    steps: any[],
    conversationState: ConversationState
): Promise<void> {
    if (!steps || !Array.isArray(steps) || steps.length === 0) {
        console.warn(`[${conversationId}] Funil inválido ou vazio.`);
        return;
    }

    const stepsToExecute = steps.sort((a: any, b: any) => (a.step || 0) - (b.step || 0));

    const replacePlaceholders = (text: string): string => {
        if (!text) return "";
        const nameToUse = conversationState.userName || "você";
        return text.replace(/\${userName}/g, nameToUse);
    };

    for (const step of stepsToExecute) {
        let messagePayload: MessagePart;
        let presenceType: 'typing' | 'recording_audio' = 'typing';

        if (step.type === 'audio' && step.audio_url) {
            presenceType = 'recording_audio'; // ✅ Valor correto
        }

        try {
            // ===========================================================
            // 1️⃣ Simulação de digitação ou gravação
            // ===========================================================
            let action = "digitando";
            let baseDelay = 2500;

            if (step.type === "audio" && step.audio_url) {
                action = "gravando áudio";
                baseDelay = 5000;
            } else if (step.type === "text") {
                const content = step.text_fallback || step.content || "";
                // Aumenta o tempo conforme o tamanho do texto (até 6s)
                const lengthFactor = Math.min(content.length / 30, 6);
                baseDelay = 1500 + lengthFactor * 500;
            } else if (["image", "video", "document"].includes(step.type)) {
                action = "enviando mídia";
                baseDelay = 3500;
            }

            console.log(`[SIMULAÇÃO] ${action} para ${userId}...`);
            await new Promise((resolve) =>
                setTimeout(resolve, Math.max(step.delayBefore || baseDelay, 1500))
            );

            // ===========================================================
            // 2️⃣ Envia a mensagem conforme o tipo
            // ===========================================================
            if (step.type === "audio" && step.audio_url) {
                await sendAudioMessage(userId, step.audio_url);
                const fallbackText = replacePlaceholders(step.text_fallback || `[Áudio]`);
                messagePayload = { type: "audio", text: fallbackText, mediaUrl: step.audio_url };
            } else if (step.type === "image" && step.content) {
                const caption = replacePlaceholders(step.caption || "");
                await sendImageMessage(userId, step.content, caption);
                messagePayload = { type: "image", text: caption || `[Imagem]`, mediaUrl: step.content };
            } else if (step.type === "document" && step.content) {
                const fileName = replacePlaceholders(step.fileName || "Documento.pdf");
                const text = `[Documento: ${fileName}]`;
                await sendDocumentMessage(userId, step.content, fileName);
                messagePayload = { type: "document", text, mediaUrl: step.content };
            } else if (step.type === "video" && step.content) {
                const caption = replacePlaceholders(step.caption || "");
                await sendVideoMessage(userId, step.content, caption);
                messagePayload = { type: "video", text: caption || `[Vídeo]`, mediaUrl: step.content };
            } else {
                const content = step.text_fallback || step.content;
                if (!content) {
                    console.warn(`[${conversationId}] Passo ${step.step} sem conteúdo.`);
                    continue;
                }
                const processedContent = replacePlaceholders(content);
                await sendTextMessage(userId, processedContent);
                messagePayload = { type: "text", text: processedContent };
            }

            // ===========================================================
            // 3️⃣ Pós-envio: salvar, atualizar e pausar
            // ===========================================================
            console.log(`[SIMULAÇÃO] Envio concluído (${action}) para ${userId}.`);
            await saveMessage(conversationId, "model", messagePayload);
            await updateConversationState(conversationId, { currentStep: step.step || 0 });

            await new Promise((resolve) =>
                setTimeout(resolve, step.delayAfter || 1200)
            );

        } catch (error) {
            console.error(`[${conversationId}] Erro ao executar passo ${step.step}:`, error);
        }
    }

    console.log(`[${conversationId}] Funil concluído com sucesso.`);
}

function buildProductDataString(product: any): string {
    if (!product) return 'Nenhum produto específico selecionado no momento.';
    return `
      - Nome do Produto: ${product.name || 'Não informado'}
      - Descrição: ${product.description || 'Não informada'}
      - Benefícios Principais: ${product.benefits?.join(', ') || 'Não informados'}
    `;
}

// --- FUNÇÃO PRINCIPAL DE CONTROLE ---

export async function processMessage(
    tenantId: string,
    userId: string,
    conversationId: string,
    userMessageText: string,
    triggerFunnelNow: boolean = false
) {
    try {
        const [conversationState, tenantConfigData, tenantProducts] = await Promise.all([
            getConversationState(conversationId),
            getTenantConfig(tenantId),
            getProductsForTenant(tenantId)
        ]);

        if (!tenantConfigData) {
            throw new Error(`Configuração não encontrada para o inquilino: ${tenantId}`);
        }
        const tenantConfig = tenantConfigData;

        if (conversationState?.botStatus === 'PAUSED') {
            console.log(`Bot está PAUSADO para a conversa ${conversationId}. Ignorando mensagem.`);
            await saveMessage(conversationId, 'user', {
                type: 'text',
                text: userMessageText,
                status: 'pending'
            });
            return;
        }

        if (!conversationState) {
            // LÓGICA PARA NOVA CONVERSA
            console.log(`Nova conversa [${conversationId}]`);
            const matchedProduct = findProductByKeywords(userMessageText, tenantProducts);

            await createConversationState(conversationId, {
                status: 'AWAITING_NAME',
                currentProductId: matchedProduct ? matchedProduct.id : null,
                tenantId: tenantId
            });

            await saveMessage(conversationId, 'user', {
                type: 'text',
                text: userMessageText,
                status: 'pending'
            });

            let welcomeText: string;
            if (matchedProduct) {
                welcomeText = `Olá, tudo bem? Que legal que você se interessou pelo *${matchedProduct.name}*! ✨ Eu sou a ${tenantConfig.botName || 'nossa assistente'} e estou aqui para te ajudar a conhecer tudo sobre ele. Mas primeiro, me diz seu nome para a gente se conhecer melhor:`;
            } else {
                welcomeText = tenantConfig.welcomeMessage || `Olá! Sou ${tenantConfig.botName || 'nossa assistente'}. Como posso te chamar?`;
            }

            if (!welcomeText) {
                console.error(`[${tenantId}] Falha crítica: welcomeText está undefined ou vazio.`);
                welcomeText = "Olá! Como posso ajudar?";
            }

            // Envia "digitando..." antes da primeira resposta
            /* sendPresenceUpdate(userId, 'typing');
            await new Promise(resolve => setTimeout(resolve, 2000)); // Pausa para o "digitando" */

            await sendTextMessage(userId, welcomeText);
            await saveMessage(conversationId, 'model', { type: 'text', text: welcomeText });
            await updateMessageStatus(conversationId, userMessageText, 'respondido');


        } else {
            // LÓGICA PARA CONVERSA EXISTENTE
            if (userMessageText) {
                await saveMessage(conversationId, 'user', {
                    type: 'text',
                    text: userMessageText,
                    status: 'pending'
                });
            }
            console.log(`[${conversationId}] Status atual: ${conversationState.status}, Trigger: ${triggerFunnelNow}, ProdID: ${conversationState.currentProductId}`);

            // LÓGICA PARA INICIAR O FUNIL IMEDIATAMENTE (APÓS CLIQUE NA LISTA)
            if (triggerFunnelNow && conversationState.status === 'IN_FUNNEL' && conversationState.currentProductId) {
                console.log(`[${conversationId}] Tentando iniciar funil para produto ID: ${conversationState.currentProductId}`);
                const product = tenantProducts.find(p => p.id === conversationState.currentProductId);

                if (product?.salesFunnel && Array.isArray(product.salesFunnel) && product.salesFunnel.length > 0) {
                    console.log(`[${conversationId}] salesFunnel VÁLIDO. Executando...`);
                    // ✅ CORREÇÃO: Passa 'conversationState'
                    await executeFunnel(userId, conversationId, product.salesFunnel, conversationState);
                    await updateConversationState(conversationId, { status: 'WAITING_GEMINI' });
                    console.log(`[${conversationId}] Funil concluído.`);
                    return;
                } else {
                    console.warn(`[${conversationId}] salesFunnel INVÁLIDO ou vazio para o produto ${product?.name}.`);
                }
                console.log(`[${conversationId}] Não foi possível iniciar o funil principal, continuando...`);
            }

            // Lógica normal baseada no status (switch/case)
            switch (conversationState.status) {
                case 'AWAITING_NAME':
                    const userName = userMessageText.trim().split(' ')[0];
                    // Cria um estado temporário com o nome atualizado para passar ao funil
                    const updatedStateWithName = { ...conversationState, userName };

                    if (conversationState.currentProductId) {
                        const product = tenantProducts.find(p => p.id === conversationState.currentProductId);
                        if (!product) throw new Error(`Produto ${conversationState.currentProductId} não encontrado para ${tenantId}`);

                        await updateConversationState(conversationId, { userName, status: 'IN_FUNNEL' });
                        /* //const responseText = `Ok, ${userName}! Vamos continuar falando sobre o *${product.name}*.`;
                        
                        //sendPresenceUpdate(userId, 'typing');
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        await sendTextMessage(userId, responseText);
                        await saveMessage(conversationId, 'model', { type: 'text', text: responseText }); 
                        await updateMessageStatus(conversationId, userMessageText, 'respondido');
*/

                        if (product.salesFunnel && Array.isArray(product.salesFunnel) && product.salesFunnel.length > 0) {
                            // ✅ CORREÇÃO: Passa 'updatedStateWithName'
                            await executeFunnel(userId, conversationId, product.salesFunnel, updatedStateWithName);
                        } else { console.warn(`[${conversationId}] Funil não encontrado para ${product.name} após AWAITING_NAME.`); }
                        await updateConversationState(conversationId, { status: 'WAITING_GEMINI' });

                    } else {
                        await updateConversationState(conversationId, { userName, status: 'SELECTING_PRODUCT' });

                        //sendPresenceUpdate(userId, 'typing');
                        await new Promise(resolve => setTimeout(resolve, 2000));

                        const productRows = tenantProducts.map(p => ({
                            id: `product_${p.id}`, title: p.name, description: p.description?.substring(0, 72) || ''
                        }));
                        await sendListMessage(
                            userId, "Ver Produtos", `Prazer, ${userName}! 😊 Estes são os produtos que oferecemos:`,
                            [{ title: "Nossos Produtos", rows: productRows }]
                        );
                        await saveMessage(conversationId, 'model', { type: 'text', text: `Enviei catálogo para ${userName}.` });
                    }
                    break;

                case 'SELECTING_PRODUCT':
                    const matchedProductByKeyword = findProductByKeywords(userMessageText, tenantProducts);
                    if (matchedProductByKeyword) {
                        await updateConversationState(conversationId, { currentProductId: matchedProductByKeyword.id, status: 'IN_FUNNEL' });
                        const responseText = `Ótima escolha! *${matchedProductByKeyword.name}*. Vou te passar as infos.`;

                        //sendPresenceUpdate(userId, 'typing');
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        await sendTextMessage(userId, responseText);
                        await saveMessage(conversationId, 'model', { type: 'text', text: responseText });
                        await updateMessageStatus(conversationId, userMessageText, 'respondido');


                        if (matchedProductByKeyword.salesFunnel && Array.isArray(matchedProductByKeyword.salesFunnel) && matchedProductByKeyword.salesFunnel.length > 0) {
                            // ✅ CORREÇÃO: Passa 'conversationState'
                            await executeFunnel(userId, conversationId, matchedProductByKeyword.salesFunnel, conversationState);
                        } else { console.warn(`[${conversationId}] Funil não encontrado para ${matchedProductByKeyword.name} após SELECTING_PRODUCT.`); }
                        await updateConversationState(conversationId, { status: 'WAITING_GEMINI' });
                    } else {
                        const responseText = `Desculpe, não consegui identificar o produto. Pode tentar digitar o nome novamente ou escolher na lista?`;
                        await sendTextMessage(userId, responseText);
                        await saveMessage(conversationId, 'model', { type: 'text', text: responseText });
                        await updateMessageStatus(conversationId, userMessageText, 'respondido');

                    }
                    break;

                case 'WAITING_GEMINI':
                case 'IN_FUNNEL':
                    console.log(`[${conversationId}] Entrou no case WAITING_GEMINI/IN_FUNNEL.`);
                    const product = tenantProducts.find(p => p.id === conversationState.currentProductId);
                    let actionTaken = false;

                    if (product?.triggeredFunnels && Array.isArray(product.triggeredFunnels)) {
                        for (const trigger of product.triggeredFunnels) {
                            if (trigger.trigger_keywords && Array.isArray(trigger.trigger_keywords) &&
                                trigger.trigger_keywords.some((kw: string) => kw && userMessageText.toLowerCase().includes(kw.toLowerCase()))) {
                                actionTaken = true;
                                console.log(`[${conversationId}] Gatilho dinâmico acionado: ${trigger.trigger_keywords.join(', ')}`);
                                if (trigger.funnel && Array.isArray(trigger.funnel) && trigger.funnel.length > 0) {
                                    // ✅ CORREÇÃO: Passa 'conversationState'
                                    await executeFunnel(userId, conversationId, trigger.funnel, conversationState);
                                } else { console.warn(`[${conversationId}] Funil do gatilho '${trigger.trigger_keywords.join(',')}' está vazio.`); }
                                await updateConversationState(conversationId, { status: 'WAITING_GEMINI' });
                                break;
                            }
                        }
                    }

                    if (!actionTaken) {
                        console.log(`[${conversationId}] Nenhum gatilho encontrado. Acionando a IA...`);
                        //sendPresenceUpdate(userId, 'typing'); // Envia "digitando" sem await

                        const historyForGemini = conversationState.history
                            ?.map(item => ({
                                role: item.role,
                                parts: item.parts
                                    ?.filter(part => part && typeof part.text === 'string')
                                    .map(part => ({ text: part.text })) ?? []
                            }))
                            .filter(item => item.parts && item.parts.length > 0) ?? [];

                        const productData = buildProductDataString(product);
                        const finalSystemPrompt = tenantConfig.geminiPromptTemplate
                            ?.replace(/\${botName}/g, tenantConfig.botName || 'Assistente')
                            .replace(/\${companyName}/g, tenantConfig.companyName || 'nossa empresa')
                            .replace(/\${clientName}/g, conversationState.userName || 'cliente')
                            .replace(/\${productData}/g, productData)
                            .replace(/\${salesPageUrl}/g, tenantConfig.salesPageUrl || '')
                            || 'Você é um assistente prestativo.';

                        console.log(`[${conversationId}] Enviando para Gemini - SystemPrompt:\n---\n${finalSystemPrompt}\n---`);
                        console.log(`[${conversationId}] Enviando para Gemini - User Message:\n---\n${userMessageText}\n---`);

                        const botResponseText = await getGeminiResponse(
                            finalSystemPrompt,
                            historyForGemini,
                            userMessageText
                        );

                        console.log(`[${conversationId}] Resposta Gemini: "${botResponseText || '(vazia)'}"`);

                        if (!botResponseText || botResponseText.trim() === "") {
                            console.error(`[${conversationId}] ERRO: Gemini retornou resposta vazia.`);
                            await sendTextMessage(userId, "Desculpe, não consegui processar. Poderia tentar de novo?");
                        } else {
                            await sendTextMessage(userId, botResponseText);
                            await saveMessage(conversationId, 'model', { type: 'text', text: botResponseText });
                            await updateMessageStatus(conversationId, userMessageText, 'respondido');
                        }
                    }
                    break;

                default:
                    console.warn(`[${conversationId}] Status desconhecido: ${conversationState.status}`);
                    const defaultResponse = "Não entendi, pode repetir?";
                    await sendTextMessage(userId, defaultResponse);
                    await saveMessage(conversationId, 'model', { type: 'text', text: defaultResponse });
                    break;
            }
        }
    } catch (error) {
        console.error(`❌ Erro CRÍTICO no fluxo principal do bot para ${conversationId}:`, error);
        if (!String(error).includes('sendTextMessage')) {
            try {
                await sendTextMessage(userId, 'Desculpe, ocorreu um erro inesperado. Tente novamente.');
            } catch (sendError) {
                console.error(`[${conversationId}] Falha ao enviar msg de erro para ${userId}:`, sendError);
            }
        }
    }
}