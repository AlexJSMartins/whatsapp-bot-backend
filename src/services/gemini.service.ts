import { GoogleGenerativeAI, Content } from '@google/generative-ai';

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
    newUserMessage: string
): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.error("Chave de API do Gemini não encontrada no .env");
        return "Desculpe, estou com um problema de configuração e não posso responder agora.";
    }

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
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

        const result = await chat.sendMessage(newUserMessage);
        const response = result.response;
        return response.text();
    } catch (error) {
        console.error("Erro na comunicação com o Gemini:", error);
        return "Desculpe, estou com dificuldades para processar sua solicitação no momento. Tente novamente em breve.";
    }
}