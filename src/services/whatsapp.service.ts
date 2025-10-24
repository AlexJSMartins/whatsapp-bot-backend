import axios from 'axios';
import { config } from '../config';

const GRAPH_API_URL = `https://graph.facebook.com/${config.meta.apiVersion}`;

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
        console.error(`Erro ao enviar payload do tipo "${payload.type}":`, error.response?.data?.error || error.message);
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