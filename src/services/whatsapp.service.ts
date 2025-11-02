import axios from 'axios';
import { config } from '../config';

const GRAPH_API_URL = `https://graph.facebook.com/${config.meta.apiVersion}`;

interface MediaUrlResponse {
    url: string;
    mime_type: string;
    sha256: string;
    file_size: number;
    id: string;
    messaging_product: string;
}

/**
 * Função genérica de baixo nível para enviar CQUALQUER payload para a API.
 */
async function sendMessagePayload(payload: any): Promise<void> {
    if (!config.meta.accessToken || !config.meta.phoneNumberId) {
        console.error("Erro Crítico: Token de acesso ou ID do número de telefone não configurados.");
        throw new Error("Credenciais da API não configuradas.");
    }
    try {
        await axios.post(
            `${GRAPH_API_URL}/${config.meta.phoneNumberId}/messages`,
            payload,
            { headers: { 'Authorization': `Bearer ${config.meta.accessToken}`, 'Content-Type': 'application/json' } }
        );
        // Log movido para as funções específicas para ser mais descritivo
    } catch (error: any) {
       if (error.response) { 
            console.error(`Erro ao enviar payload do tipo "${payload.type}":`, error.response?.data?.error || error.message);
        } else {
            console.error(`Erro ao enviar payload do tipo "${payload.type}":`, error.message);
        }
        throw error; // Re-lança o erro
    }
}

// --- FUNÇÕES DE ENVIO DE MENSAGEM ---

export async function sendTextMessage(to: string, text: string) {
    const payload = { messaging_product: "whatsapp", to, type: "text", text: { body: text } };
    await sendMessagePayload(payload);
    console.log(`[API] Mensagem do tipo "text" enviada para ${to}!`);
}

export async function sendImageMessage(to: string, url: string, caption = '') {
    const payload = { messaging_product: "whatsapp", to, type: "image", image: { link: url, caption } };
    await sendMessagePayload(payload);
    console.log(`[API] Mensagem do tipo "image" enviada para ${to}!`);
}

export async function sendAudioMessage(to: string, url: string) {
    const payload = { messaging_product: "whatsapp", to, type: "audio", audio: { link: url } };
    await sendMessagePayload(payload);
    console.log(`[API] Mensagem do tipo "audio" enviada para ${to}!`);
}

export async function sendDocumentMessage(to: string, url: string, fileName = 'Documento.pdf') {
    const payload = { messaging_product: "whatsapp", to, type: "document", document: { link: url, filename: fileName } };
    await sendMessagePayload(payload);
    console.log(`[API] Mensagem do tipo "document" enviada para ${to}!`);
}

export async function sendVideoMessage(to: string, url: string, caption = '') {
    const payload = { messaging_product: "whatsapp", to, type: "video", video: { link: url, caption } };
    await sendMessagePayload(payload);
    console.log(`[API] Mensagem do tipo "video" enviada para ${to}!`);
}
/**
 * Envia um documento a partir de uma URL pública.
 * @param to - Número do destinatário.
 * @param url - URL pública do documento (ex: https://.../documento.pdf).
 * @param fileName - Nome do arquivo que aparecerá para o usuário.
 */


/**
 * Envia uma Mensagem de Lista interativa.
 * @param to - Número do destinatário.
 * @param buttonText - O texto do botão que abre a lista (ex: "Ver Produtos").
 * @param title - O título principal da lista (opcional).
 * @param bodyText - O texto descritivo acima da lista.
 * @param sections - Um array de seções, cada uma contendo um título e um array de 'rows'.
 */
export async function sendListMessage(
    to: string,
    buttonText: string,
    bodyText: string,
    sections: Array<{ title: string; rows: Array<{ id: string; title: string; description?: string }> }>
) {
    const payload = {
        messaging_product: "whatsapp",
        to: to,
        type: "interactive",
        interactive: {
            type: "list",
            header: { // Opcional: pode adicionar um header de texto
                type: "text",
                text: "Nosso Catálogo ✨" // Exemplo de Título
            },
            body: {
                text: bodyText,
            },
            footer: { // Opcional: pode adicionar um rodapé
                text: "Selecione uma opção abaixo:"
            },
            action: {
                button: buttonText,
                sections: sections,
            },
        },
    };
    await sendMessagePayload(payload);
    console.log(`[API] Mensagem do tipo "interactive" (lista) enviada para ${to}!`)
}


/**
 * Envia uma notificação para a API da Meta para marcar uma mensagem específica como lida.
 * @param messageId - O ID da mensagem recebida (wamid).
 */
export async function markMessageAsRead(messageId: string): Promise<void> {
    const payload = {
        messaging_product: "whatsapp",
        status: "read",
        message_id: messageId,
    };

    // Faz uma chamada 'POST' para o endpoint do NÚMERO DE TELEFONE,
    // mas com um payload diferente do de envio de mensagem.
    try {
        await axios.post(
            `${GRAPH_API_URL}/${config.meta.phoneNumberId}/messages`,
            payload,
            {
                headers: {
                    'Authorization': `Bearer ${config.meta.accessToken}`,
                    'Content-Type': 'application/json',
                },
            }
        );
        console.log(`[API] Mensagem ${messageId} marcada como lida.`);
    } catch (error: any) {
        console.warn(`[API] Falha ao marcar mensagem ${messageId} como lida:`, error.response?.data || error.message);
    }
}

/**
 * Busca a URL de uma mídia (imagem, áudio, etc.) a partir do seu ID.
 * @param mediaId O ID da mídia fornecido pelo Webhook.
 * @returns A URL temporária (válida por 5 minutos) e o mimetype.
 */
export async function getMediaUrl(mediaId: string): Promise<{ url: string, mimeType: string }> {
    if (!config.meta.accessToken) {
        throw new Error("Token de acesso da Meta não configurado.");
    }
    const url = `${GRAPH_API_URL}/${mediaId}`;
    try {
        const response = await axios.get<MediaUrlResponse>(url, {
            headers: { 'Authorization': `Bearer ${config.meta.accessToken}` }
        });

        if (response.data.url) {
            return { url: response.data.url, mimeType: response.data.mime_type };
        } else {
            throw new Error("Resposta da API da Meta não contém URL.");
        }
    } catch (error: any) {
       if (error.response) {
            console.warn(`[API] Falha ao buscar URL da mídia ${mediaId}:`, error.response?.data?.error || error.message);
        } else {
            console.warn(`[API] Falha ao buscar URL da mídia ${mediaId}:`, error.message);
        }
        throw error;
    }
}

/**
 * Baixa um arquivo de mídia da URL fornecida pela Meta.
 * @param mediaUrl A URL temporária (exige autenticação).
 * @returns O buffer do arquivo.
 */
export async function downloadMedia(mediaUrl: string): Promise<Buffer> {
    if (!config.meta.accessToken) {
        throw new Error("Token de acesso da Meta não configurado.");
    }
    try {
        const response = await axios.get<ArrayBuffer>(mediaUrl, {
            headers: { 'Authorization': `Bearer ${config.meta.accessToken}` },
            responseType: 'arraybuffer' // Essencial para baixar o arquivo
        });
        return Buffer.from(response.data);
    } catch (error: any) {
        if (error.response) {
            console.error(`Erro ao baixar mídia da URL ${mediaUrl}:`, error.response?.data || error.message);
        } else {
            console.error(`Erro ao baixar mídia da URL ${mediaUrl}:`, error.message);
        }
        throw new Error("Falha ao baixar mídia.");
    }
}

/**
 * Envia um indicador de presença (digitando ou gravando) para o usuário.
 * @param to - O número do destinatário (ID do usuário).
 * @param state - O estado: 'typing' (digitando) ou 'recording_audio' (gravando áudio).
 */
/* export async function sendPresenceUpdate(to: string, state: 'typing' | 'recording_audio') {
    const payload = {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: to,
        
        sender_action: {
            "action": state 
        }
    };
    
    try {
        await axios.post(
            `${GRAPH_API_URL}/${config.meta.phoneNumberId}/messages`,
            payload,
            {
                headers: {
                    'Authorization': `Bearer ${config.meta.accessToken}`,
                    'Content-Type': 'application/json',
                },
            }
        );
        console.log(`[API] Enviando status '${state}' para ${to}.`);
    } catch (error: any) {
        
        console.warn(`[API] Falha ao enviar status de presença:`, error.response?.data || error.message);
    }
} */