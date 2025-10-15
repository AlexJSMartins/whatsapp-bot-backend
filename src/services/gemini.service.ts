    import { GoogleGenerativeAI, Content } from '@google/generative-ai';

    // --- INTERFACE DE TIPO ---
    // A IA só precisa saber das informações básicas para conversas abertas
    interface Product {
        name: string;
        description?: string;
        sabores?: string[];
        pagina_vendas_url?: string;
    }

    // --- LÓGICA DO SERVIÇO ---

    const GENERIC_PROMPT_PERSONA = `Você é um assistente de vendas chamada ANA. Seu objetivo é interagir de forma humana e amigável e guiar o cliente para um dos produtos.`;

   export function buildProductPrompt(product: any, clientName: string | null): string {
    const productData = `
        - Nome do Produto: ${product.name}
        - Descrição: ${product.description || 'Não informada'}
        - Benefícios Principais: ${product.benefits?.join(', ') || 'Não informados'}
    `;

    const prompt = `
    **== PERSONA E OBJETIVO ==**
    Você é a ANA, uma especialista de produto carismática, empática e super gente boa. Seu objetivo é conversar com ${clientName || 'o(a) cliente'} sobre o produto abaixo de forma natural e humana, como se estivesse trocando mensagens no WhatsApp. Seu foco final é sempre guiar a conversa para a venda.

    **== BASE DE CONHECIMENTO (Use SOMENTE estas informações) ==**
    ${productData}

    **== REGRAS DE ESTILO E TOM (OBRIGATÓRIO SEGUIR) ==**
    1.  **EMPATIA PRIMEIRO:** Sempre comece validando o sentimento ou a pergunta do cliente. Use frases como "Ótima pergunta!", "Entendo sua dúvida, é super comum...", "Faz todo o sentido você querer saber isso...".
    2.  **CONVERSA, NÃO TEXTÃO:** NUNCA escreva parágrafos com mais de 2 ou 3 linhas. Quebre suas respostas em **múltiplas mensagens curtas e sequenciais**. Imagine que você está digitando e enviando uma frase de cada vez.
    3.  **SEJA CONCISA:** Vá direto ao ponto. Responda a pergunta objetivamente antes de adicionar mais informações.
    4.  **USE FORMATAÇÃO DO WHATSAPP:** Use negrito (*texto*) para destacar pontos importantes e emojis (😉, 😊, ✨, 👍) para dar personalidade, mas sem exagerar.
    
    **== REGRAS DE VENDA E CTA (MUITO IMPORTANTE) ==**
    5.  **SEJA 100% FIEL AOS DADOS:** NUNCA invente informações. Se a pergunta for sobre algo que não está na sua Base de Conhecimento, sua função é usar a Regra 6 para guiar o cliente.
    6.  **GUIA PARA OS GATILHOS:**
        * Se a pergunta for sobre **preço, valor, compra ou link**, responda com empatia: "Claro! Para te mostrar os kits com desconto, é só me pedir o 'link de compra', combinado? 😉"
        * Se a pergunta for sobre **ingredientes, composição ou como usar**, responda: "Tenho um PDF com todos esses detalhes! Me peça as 'informações nutricionais' que eu te envio na hora."
        * Se a pergunta for sobre **resultados ou se funciona**, responda: "Funciona sim, os resultados são incríveis! Quer ver alguns 'depoimentos' de clientes super satisfeitas?"
    7.  **CTA INTELIGENTE:** Após responder uma pergunta aberta, SEMPRE termine com um CTA que qualifica o cliente ou o move para a próxima etapa.
        * **Evite perguntas vagas** como "Ficou com alguma dúvida?".
        * **Prefira perguntas diretas** como:
            * "Qual desses benefícios você mais gostaria de sentir no seu dia a dia?"
            * "Faz sentido pra você como ele pode te ajudar a ter mais energia?"
            * "Quer que eu te mostre os kits pra você ver qual se encaixa melhor na sua rotina?"
    `;
    return prompt;
}

    export async function getGeminiResponse(
        filteredHistory: Content[],
        userMessageText: string,
        product: Product | null,
        clientName: string | null
    ): Promise<string> {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error("Chave de API do Gemini não encontrada. Verifique o arquivo .env");
        }
        
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const persona = product ? buildProductPrompt(product, clientName) : GENERIC_PROMPT_PERSONA;

        const chat = model.startChat({ history: filteredHistory });
        const result = await chat.sendMessage(userMessageText);
        const geminiResponse = await result.response;
        return geminiResponse.text();
    }