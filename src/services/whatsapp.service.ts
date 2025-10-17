import axios from 'axios';
import { config } from '../config';

const GRAPH_API_URL = `https://graph.facebook.com/${config.meta.apiVersion}`;

/**
 * Função genérica para enviar um payload de mensagem para a API da Meta.
 * @param payload - O objeto de dados da mensagem a ser enviado.
 */
async function sendMessagePayload(payload: any): Promise<void> {
    if (!config.meta.accessToken || !config.meta.phoneNumberId) {
        console.error("Erro Crítico: Token de acesso ou ID do número de telefone não configurados no .env");
        return;
    }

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
        console.log(`Mensagem do tipo "${payload.type}" enviada com sucesso para ${payload.to}!`);
    } catch (error: any) {
        console.error(`Erro ao enviar mensagem do tipo "${payload.type}":`, error.response?.data || error.message);
    }
}

// ===================================================================
// FUNÇÕES EXPORTADAS PARA O BOT USAR
// ===================================================================

/**
 * Envia uma mensagem de texto simples.
 * @param to - Número do destinatário.
 * @param text - Conteúdo da mensagem.
 */
export async function sendTextMessage(to: string, text: string) {
    const payload = {
        messaging_product: "whatsapp",
        to: to,
        type: "text",
        text: { body: text },
    };
    await sendMessagePayload(payload);
}

/**
 * Envia uma imagem a partir de uma URL pública.
 * @param to - Número do destinatário.
 * @param url - URL pública da imagem (ex: https://.../imagem.png).
 * @param caption - Legenda da imagem (opcional).
 */
export async function sendImageMessage(to: string, url: string, caption = '') {
    const payload = {
        messaging_product: "whatsapp",
        to: to,
        type: "image",
        image: { link: url, caption: caption },
    };
    await sendMessagePayload(payload);
}

/**
 * Envia um áudio a partir de uma URL pública.
 * @param to - Número do destinatário.
 * @param url - URL pública do áudio (ex: https://.../audio.mp3).
 */
export async function sendAudioMessage(to: string, url: string) {
    const payload = {
        messaging_product: "whatsapp",
        to: to,
        type: "audio",
        audio: { link: url },
    };
    await sendMessagePayload(payload);
}

/**
 * Envia um vídeo a partir de uma URL pública.
 * @param to - Número do destinatário.
 * @param url - URL pública do vídeo.
 * @param caption - Legenda do vídeo (opcional).
 */
export async function sendVideoMessage(to: string, url: string, caption = '') {
    await sendMessagePayload({ messaging_product: "whatsapp", to, type: "video", video: { link: url, caption } });
}

/**
 * Envia um documento a partir de uma URL pública.
 * @param to - Número do destinatário.
 * @param url - URL pública do documento (ex: https://.../documento.pdf).
 * @param fileName - Nome do arquivo que aparecerá para o usuário.
 */
export async function sendDocumentMessage(to: string, url: string, fileName = 'Documento.pdf') {
    const payload = {
        messaging_product: "whatsapp",
        to: to,
        type: "document",
        document: { link: url, filename: fileName },
    };
    await sendMessagePayload(payload);
}