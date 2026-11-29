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
    updateMessageStatus,
    TenantConfig,
} from '../services/firebase.service';
import {
    sendTextMessage,
    sendImageMessage,
    sendAudioMessage,
    sendDocumentMessage,
    sendVideoMessage,
    sendListMessage,
    //sendPresenceUpdate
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

export async function executeFunnel(
    userId: string,
    conversationId: string,
    steps: any[],
    conversationState: ConversationState,
    tenantAccessToken: string,
    phoneNumberId: string
): Promise<void> {
    if (!steps || !Array.isArray(steps) || steps.length === 0) {
        console.warn(`[${conversationId}] Funil inválido ou vazio.`);
        return;
    }

    const stepsToExecute = steps.sort((a: any, b: any) => (a.step || 0) - (b.step || 0));

    const replacePlaceholders = (text: string): string => {
        if (!text) return "";
        // Garante que 'userName' exista, senão usa 'você'
        const nameToUse = conversationState.userName || "você";
        return text.replace(/\${userName}/g, nameToUse);
    };

    for (const step of stepsToExecute) {
        let messagePayload: MessagePart;
        let presenceType: 'typing' | 'recording_audio' = 'typing';

        if (step.type === 'audio' && step.audio_url) {
            presenceType = 'recording_audio';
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
                await sendAudioMessage(userId, step.audio_url, tenantAccessToken, phoneNumberId);
                const fallbackText = replacePlaceholders(step.text_fallback || `[Áudio]`);
                messagePayload = { type: "audio", text: fallbackText, mediaUrl: step.audio_url };
            } else if (step.type === "image" && step.content) {
                const caption = replacePlaceholders(step.caption || "");
                await sendImageMessage(userId, step.content, caption, tenantAccessToken, phoneNumberId);
                messagePayload = { type: "image", text: caption || `[Imagem]`, mediaUrl: step.content };
            } else if (step.type === "document" && step.content) {
                const fileName = replacePlaceholders(step.fileName || "Documento.pdf");
                const text = `[Documento: ${fileName}]`;
                await sendDocumentMessage(userId, step.content, fileName, tenantAccessToken, phoneNumberId);
                messagePayload = { type: "document", text, mediaUrl: step.content };
            } else if (step.type === "video" && step.content) {
                const caption = replacePlaceholders(step.caption || "");
                await sendVideoMessage(userId, step.content, caption, tenantAccessToken, phoneNumberId);
                messagePayload = { type: "video", text: caption || `[Vídeo]`, mediaUrl: step.content };
            } else {
                const content = step.text_fallback || step.content;
                if (!content) {
                    console.warn(`[${conversationId}] Passo ${step.step} sem conteúdo.`);
                    continue;
                }
                const processedContent = replacePlaceholders(content);
                await sendTextMessage(userId, processedContent, tenantAccessToken, phoneNumberId);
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
    tenantConfig: TenantConfig,
    userMessage: MessagePart,
    triggerFunnelNow: boolean = false,
    phoneNumberId: string
    
) {
    try {
        // Mudado de 'const' para 'let' para permitir reatribuição
        let [conversationState, tenantProducts] = await Promise.all([
            getConversationState(conversationId),
            getProductsForTenant(tenantId)
        ]);

        if (conversationState?.botStatus === 'PAUSED') {
            console.log(`Bot está PAUSADO para a conversa ${conversationId}. Ignorando mensagem.`);
           await saveMessage(conversationId, 'user', {
                ...userMessage,
                status: 'pending'
            });
            return;
        }

        if (!conversationState) {
            // LÓGICA PARA NOVA CONVERSA
            console.log(`Nova conversa [${conversationId}]`);
            const matchedProduct = findProductByKeywords(userMessage.type, tenantProducts);

            // 1. Define o estado inicial
            const newConversationData: Partial<ConversationState> = {
                tenantId: tenantId,
                currentProductId: matchedProduct ? matchedProduct.id : null,
                status: matchedProduct ? 'IN_FUNNEL' : 'WAITING_GEMINI',
                mainFunnelExecuted: false,
                userName: null
            };

            // 2. CRIA O ESTADO PRIMEIRO (com history: [])
            await createConversationState(conversationId, newConversationData);
            console.log(`[${conversationId}] Documento de conversa criado.`);

            // 3. SALVA A MENSAGEM DO USUÁRIO *DEPOIS*
            // A função saveMessage vai ler o doc (com history: []) e adicionar a mensagem
            await saveMessage(conversationId, 'user', userMessage);
            console.log(`[${conversationId}] Primeira mensagem do usuário salva.`);

            // 4. Recarrega o estado completo para usar no switch logo abaixo
            conversationState = (await getConversationState(conversationId))!;

        } else {
            // LÓGICA PARA CONVERSA EXISTENTE (Já salva a mensagem corretamente)
            
                await saveMessage(conversationId, 'user', userMessage);
                console.log(`[${conversationId}] Mensagem do usuário salva.`);
            }

        console.log(`[${conversationId}] Status atual: ${conversationState.status}, Trigger: ${triggerFunnelNow}, ProdID: ${conversationState.currentProductId}`);

        // Lógica para determinar se o funil deve ser acionado

        // Lógica normal baseada no status (switch/case)
        switch (conversationState.status) {

            // ===========================================================
            // === CASES OBSOLETOS (Apenas para segurança) ===
            // ===========================================================
            case 'AWAITING_NAME':
            case 'SELECTING_PRODUCT':
                console.warn(`[${conversationId}] Status obsoleto ${conversationState.status} encontrado. Redirecionando para WAITING_GEMINI.`);
                await updateConversationState(conversationId, { status: 'WAITING_GEMINI' });
            // (Fallthrough intencional para o case WAITING_GEMINI)

            // ===========================================================
            // === LÓGICA PRINCIPAL 
            // ===========================================================
            case 'WAITING_GEMINI':
            case 'IN_FUNNEL':
                console.log(`[${conversationId}] Entrou no case WAITING_GEMINI/IN_FUNNEL.`);

                
                let product = tenantProducts.find(p => p.id === conversationState.currentProductId);
                let actionTaken = false;


                // Se não temos produto (ex: 'Oi' -> IA -> 'Quero o Produto X'), TENTE ENCONTRAR AGORA
                if (!product) {
                    const matchedProduct = findProductByKeywords(userMessage.type, tenantProducts);

                    if (matchedProduct) {
                        console.log(`[${conversationId}] Produto ${matchedProduct.name} encontrado na mensagem!`);
                        product = matchedProduct; // Define o produto para esta execução

                        // Atualiza o estado no banco para futuras interações
                        await updateConversationState(conversationId, {
                            currentProductId: matchedProduct.id,
                            status: 'IN_FUNNEL' // Força o status para o funil
                        });

                        // Atualiza o estado local para o resto desta função
                        conversationState.currentProductId = matchedProduct.id;
                        conversationState.status = 'IN_FUNNEL';
                    }
                }
                


                // ===========================================================
                // === LÓGICA PARA INICIAR O FUNIL PRINCIPAL (A "APRESENTAÇÃO") ===
                // ===========================================================
                
                if (
                    product &&
                    conversationState.status === 'IN_FUNNEL' &&
                    !conversationState.mainFunnelExecuted
                ) {
                    console.log(`[${conversationId}] Iniciando funil principal para ${product.name}.`);

                    if (product.salesFunnel && Array.isArray(product.salesFunnel) && product.salesFunnel.length > 0) {

                        // ✅ APRESENTAÇÃO DO "BOT"
                        

                        const introText = `Oiê, tudo bem? 🥰 Sou a ${tenantConfig.botName || 'Bruna'}, consultora especialista da ${tenantConfig.companyName || 'Saviora'}! 
Nós somos uma marca focada em tratamentos de alta performance com fórmulas importadas que entregam resultados rápidos.✨

Estou aqui para te ajudar a tirar todas as dúvidas sobre ${product.name} 😊`;

                        await sendTextMessage(userId, introText, tenantConfig.accessToken, phoneNumberId);
                        await saveMessage(conversationId, 'model', { type: 'text', text: introText });

                        await new Promise(resolve => setTimeout(resolve, 2500)); // Simula "digitando"

                        await executeFunnel(
                            userId,
                            conversationId,
                            product.salesFunnel,
                            conversationState,
                            tenantConfig.accessToken,
                            phoneNumberId
                            );

                        await updateConversationState(conversationId, {
                            status: 'WAITING_GEMINI',
                            mainFunnelExecuted: true // Seta o flag
                        });

                        await updateMessageStatus(conversationId, userMessage.type, 'respondido');
                        actionTaken = true;

                    } else {
                        console.warn(`[${conversationId}] 'IN_FUNNEL' mas salesFunnel está vazio. Indo para Gemini.`);
                        await updateConversationState(conversationId, { status: 'WAITING_GEMINI', mainFunnelExecuted: true });
                    }
                }

                // ===========================================================
                // === GATILHOS (`triggeredFunnels`) ===
                // ===========================================================
                if (
                    !actionTaken &&
                    product?.triggeredFunnels &&
                    Array.isArray(product.triggeredFunnels)
                ) {
                    for (const trigger of product.triggeredFunnels) {
                        if (trigger.trigger_keywords && Array.isArray(trigger.trigger_keywords) &&
                            trigger.trigger_keywords.some((kw: string) => kw && userMessage.type.toLowerCase().includes(kw.toLowerCase()))) {

                            actionTaken = true;
                            console.log(`[${conversationId}] Gatilho dinâmico acionado: ${trigger.trigger_keywords.join(', ')}`);

                            if (trigger.funnel && Array.isArray(trigger.funnel) && trigger.funnel.length > 0) {
                                await executeFunnel(userId, conversationId, trigger.funnel, conversationState, tenantConfig.accessToken, phoneNumberId);
                            } else {
                                console.warn(`[${conversationId}] Funil do gatilho '${trigger.trigger_keywords.join(',')}' está vazio.`);
                            }

                            await updateConversationState(conversationId, { status: 'WAITING_GEMINI' });
                            await updateMessageStatus(conversationId, userMessage.type, 'respondido');
                            break;
                        }
                    }
                }

                // ===========================================================
                // === Lógica do Gemini (Fallback) ===
                // ===========================================================
                if (!actionTaken) {
                    console.log(`[${conversationId}] Nenhuma ação de funil tomada. Acionando a IA...`);

                    const historyForGemini = conversationState.history
                        ?.map(item => ({
                            role: item.role,
                            parts: item.parts
                                ?.filter(part => part && part.type === 'text' && typeof part.text === 'string')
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
                   console.log(`[${conversationId}] Enviando para Gemini - User Message Type: ${userMessage.type}`);

                    const botResponseText = await getGeminiResponse(
                        finalSystemPrompt,
                        historyForGemini,
                        userMessage,
                        tenantConfig.geminiApiKey
                    );

                    console.log(`[${conversationId}] Resposta Gemini: "${botResponseText || '(vazia)'}"`);

                    if (!botResponseText || botResponseText.trim() === "") {
                        console.error(`[${conversationId}] ERRO: Gemini retornou resposta vazia.`);
                        await sendTextMessage(userId, "Desculpe, não consegui processar. Poderia tentar de novo?", tenantConfig.accessToken, phoneNumberId);
                    } else {
                        await sendTextMessage(userId, botResponseText, tenantConfig.accessToken, phoneNumberId);
                        await saveMessage(conversationId, 'model', { type: 'text', text: botResponseText });
                        await updateMessageStatus(conversationId, userMessage.type, 'respondido');
                    }
                }
                break;

            default:
                console.warn(`[${conversationId}] Status desconhecido: ${conversationState.status}`);
                const defaultResponse = "Não entendi, pode repetir?";
                await sendTextMessage(userId, defaultResponse, tenantConfig.accessToken, phoneNumberId);
                await saveMessage(conversationId, 'model', { type: 'text', text: defaultResponse });
                break;
        }

       
    } catch (error) {
        console.error(`❌ Erro CRÍTICO no fluxo principal do bot para ${conversationId}:`, error);
        if (!String(error).includes('sendTextMessage')) {
            try {
                await sendTextMessage(userId, 'Desculpe, ocorreu um erro inesperado. Tente novamente.', tenantConfig.accessToken, phoneNumberId);
            } catch (sendError) {
                console.error(`[${conversationId}] Falha ao enviar msg de erro para ${userId}:`, sendError);
            }
        }
    }
}