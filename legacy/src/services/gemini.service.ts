import { GoogleGenerativeAI, Content, Part } from '@google/generative-ai';

import { MessagePart } from './firebase.service';

/**
* Serviço genérico para obter uma resposta do modelo Gemini.
* Ele recebe um prompt de sistema, o histórico da conversa e a nova mensagem do usuário.
* * @param systemPrompt O conjunto de instruções que define a persona e as regras da IA.
* @param history O histórico da conversa até o momento, já formatado.
* @param newUserMessage A nova mensagem do usuário a ser respondida.
* @returns A resposta em texto da IA.
*/
export async function getGeminiResponse(
    systemPrompt: string,
    history: Content[],
    newUserMessage: MessagePart,
    geminiApiKey: string

): Promise<string> {

    if (!geminiApiKey) {
        console.error("Chave de API do Gemini não fornecida para este tenant.");
        return "Desculpe, estou com um problema de configuração e não posso responder agora.";
    }

    try {
        const genAI = new GoogleGenerativeAI(geminiApiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        // Inicia o chat com o prompt do sistema como a primeira instrução
        const chat = model.startChat({
            history: [
                { role: "user", parts: [{ text: systemPrompt }] },
                { role: "model", parts: [{ text: "Entendido. Estou pronto para ajudar seguindo essas regras." }] },
                ...history,
            ],
            //generationConfig: { maxOutputTokens: 500 }, // Limita a resposta a 500 tokens
        });

        const userParts: Part[] = [];

        if (newUserMessage.type === 'audio' && newUserMessage.rawData && newUserMessage.mimeType) {
            console.log(`[Gemini] Enviando áudio (MimeType: ${newUserMessage.mimeType})...`);
            // 1. Adiciona o áudio em Base64
            userParts.push({
                inlineData: {
                    mimeType: newUserMessage.mimeType,
                    data: newUserMessage.rawData,
                },
            });
            // 2. Adiciona um prompt de texto para guiar o Gemini
            userParts.push({
                text: "(O usuário enviou o áudio acima. Responda diretamente ao conteúdo dele, sem precisar transcrevê-lo. Forneça uma resposta completa com base no que foi dito.)",
            });

        } else {
            // Fallback: Se for texto ou se o áudio falhou no upload (rawData está vazio)
            console.log(`[Gemini] Enviando texto: "${newUserMessage.text}"`);
            userParts.push({ text: newUserMessage.text });
     }

        const result = await chat.sendMessage(userParts);
        const response = result.response;
        return response.text();
    } catch (error) {
        console.error("Erro na comunicação com o Gemini:", error);
        return "Desculpe, estou com dificuldades para processar sua solicitação no momento. Tente novamente em breve.";
    }
}