// backend/src/utils/whatsapp/whatsapp.service.ts
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { MediaUrlResponse } from '../bot.types';
import FormData from 'form-data';
import { Readable } from 'stream';

interface MetaMediaUploadResponse {
  id: string;
}

@Injectable()
export class WhatsappService {
  private readonly graphApiBaseUrl: string;

  constructor(private configService: ConfigService) {
    const apiVersion = this.configService.get<string>('META_API_VERSION');
    if (!apiVersion) {
      throw new InternalServerErrorException(
        'META_API_VERSION não está definida no .env',
      );
    }
    this.graphApiBaseUrl = `https://graph.facebook.com/${apiVersion}`;
  }

  // --- (Funções de envio por LINK: sendTextMessage, etc. ... Ficam aqui) ---
  // ... (sendTextMessage, sendImageMessage, etc. ... )
  
  async sendTextMessage(
    to: string,
    text: string,
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body: text },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    console.log(
      `[API] Mensagem do tipo "text" enviada para ${to} de (${phoneNumberId})!`,
    );
  }

  async sendImageMessage(
    to: string,
    url: string,
    caption = '',
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'image',
      image: { link: url, caption },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    console.log(
      `[API] Mensagem do tipo "image" enviada para ${to} de (${phoneNumberId})!`,
    );
  }

  async sendAudioMessage(
    to: string,
    url: string,
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'audio',
      audio: { link: url },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    console.log(
      `[API] Mensagem do tipo "audio" enviada para ${to} de (${phoneNumberId})!`,
    );
  }

  async sendDocumentMessage(
    to: string,
    url: string,
    fileName = 'Documento.pdf',
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'document',
      document: { link: url, filename: fileName },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    console.log(
      `[API] Mensagem do tipo "document" enviada para ${to} de (${phoneNumberId})!`,
    );
  }

  async sendVideoMessage(
    to: string,
    url: string,
    caption = '',
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'video',
      video: { link: url, caption },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    console.log(
      `[API] Mensagem do tipo "video" enviada para ${to} de (${phoneNumberId})!`,
    );
  }

  async sendListMessage(
    to: string,
    buttonText: string,
    bodyText: string,
    sections: Array<{
      title: string;
      rows: Array<{ id: string; title: string; description?: string }>;
    }>,
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to: to,
      type: 'interactive',
      interactive: {
        type: 'list',
        header: { type: 'text', text: 'Nosso Catálogo ✨' },
        body: { text: bodyText },
        footer: { text: 'Selecione uma opção abaixo:' },
        action: { button: buttonText, sections: sections },
      },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    console.log(
      `[API] Mensagem do tipo "interactive" (lista) enviada para ${to} de (${phoneNumberId})!`,
    );
  }

  // =======================================================
  // FUNÇÕES DE UPLOAD E ENVIO POR ID
  // =======================================================

  async uploadMediaToMeta(
    file: Express.Multer.File,
    phoneNumberId: string,
    tenantAccessToken: string,
  ): Promise<string> {
    const url = `${this.graphApiBaseUrl}/${phoneNumberId}/media`;

    const fileStream = Readable.from(file.buffer);
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('file', fileStream, {
      filename: file.originalname,
      contentType: file.mimetype,
    });

    try {
      const response = await axios.post<MetaMediaUploadResponse>(url, form, {
        headers: {
          ...form.getHeaders(),
          Authorization: `Bearer ${tenantAccessToken}`,
        },
      });

      if (response.data && response.data.id) {
        console.log(
          `[API] Mídia ${file.originalname} enviada para Meta. ID: ${response.data.id}`,
        );
        return response.data.id;
      }
      throw new Error('Falha ao obter ID de mídia da Meta');
    } catch (error: any) {
      console.error(
        `[API] Erro ao fazer upload da mídia para Meta:`,
        error.response?.data?.error || error.message,
      );
      throw new InternalServerErrorException('Falha no upload para Meta');
    }
  }

  // 🔽🔽🔽 **INÍCIO DAS CORREÇÕES (ADICIONANDO LOGS)** 🔽🔽🔽

  async sendImageMessageById(
    to: string,
    mediaId: string,
    caption = '',
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'image',
      image: { id: mediaId, caption },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    // LOG ADICIONADO
    console.log(
      `[API] Mensagem do tipo "image" (por ID) enviada para ${to}!`,
    );
  }

  async sendAudioMessageById(
    to: string,
    mediaId: string,
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'audio',
      audio: { id: mediaId },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    // LOG ADICIONADO
    console.log(
      `[API] Mensagem do tipo "audio" (por ID) enviada para ${to}!`,
    );
  }

  async sendDocumentMessageById(
    to: string,
    mediaId: string,
    fileName = 'Documento.pdf',
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'document',
      document: { id: mediaId, filename: fileName },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    // LOG ADICIONADO
    console.log(
      `[API] Mensagem do tipo "document" (por ID) enviada para ${to}!`,
    );
  }

  async sendVideoMessageById(
    to: string,
    mediaId: string,
    caption = '',
    tenantAccessToken: string,
    phoneNumberId: string,
  ) {
    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'video',
      video: { id: mediaId, caption },
    };
    await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
    // LOG ADICIONADO
    console.log(
      `[API] Mensagem do tipo "video" (por ID) enviada para ${to}!`,
    );
  }
  
  // 🔼🔼🔼 **FIM DAS CORREÇÕES** 🔼🔼🔼

  // --- (Funções 'markMessageAsRead', 'getMediaUrl', 'downloadMedia'...) ---
  // ...
  async markMessageAsRead(
    messageId: string,
    tenantAccessToken: string,
    phoneNumberId: string,
  ): Promise<void> {
    const payload = {
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: messageId,
    };
    try {
      await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
      console.log(`[API] Mensagem ${messageId} marcada como lida.`);
    } catch (error: any) {
      console.warn(
        `[API] Falha ao marcar mensagem ${messageId} como lida:`,
        error.response?.data || error.message,
      );
    }
  }

  async getMediaUrl(
    mediaId: string,
    tenantAccessToken: string,
  ): Promise<{ url: string; mimeType: string }> {
    if (!tenantAccessToken) {
      throw new Error('Token de acesso da Meta não configurado.');
    }
    const url = `${this.graphApiBaseUrl}/${mediaId}`;
    try {
      const response = await axios.get<MediaUrlResponse>(url, {
        headers: { Authorization: `Bearer ${tenantAccessToken}` },
      });

      if (response.data.url) {
        return { url: response.data.url, mimeType: response.data.mime_type };
      } else {
        throw new Error('Resposta da API da Meta não contém URL.');
      }
    } catch (error: any) {
      if (error.response) {
        console.warn(
          `[API] Falha ao buscar URL da mídia ${mediaId}:`,
          error.response?.data?.error || error.message,
        );
      } else {
        console.warn(
          `[API] Falha ao buscar URL da mídia ${mediaId}:`,
          error.message,
        );
      }
      throw error;
    }
  }

  async downloadMedia(
    mediaUrl: string,
    tenantAccessToken: string,
  ): Promise<Buffer> {
    if (!tenantAccessToken) {
      throw new Error('Token de acesso da Meta não configurado.');
    }
    try {
      const response = await axios.get<ArrayBuffer>(mediaUrl, {
        headers: { Authorization: `Bearer ${tenantAccessToken}` },
        responseType: 'arraybuffer',
      });
      return Buffer.from(response.data);
    } catch (error: any) {
      if (error.response) {
        console.error(
          `Erro ao baixar mídia da URL ${mediaUrl}:`,
          error.response?.data || error.message,
        );
      } else {
        console.error(`Erro ao baixar mídia da URL ${mediaUrl}:`, error.message);
      }
      throw new Error('Falha ao baixar mídia.');
    }
  }

  // --- MÉTODO INTERNO (PRIVADO) ---

  private async sendMessagePayload(
    payload: any,
    tenantAccessToken: string,
    phoneNumberId: string,
  ): Promise<void> {
    if (!tenantAccessToken || !phoneNumberId) {
      console.error(
        'Erro Crítico: Tentativa de envio sem tenantAccessToken ou phoneNumberId.',
      );
      throw new Error('Credenciais do Tenant não configuradas.');
    }
    
    // 🔽🔽🔽 ADICIONE O LOG DE DIAGNÓSTICO AQUI 🔽🔽🔽
    console.log(`[SEND] Enviando Payload tipo: ${payload.type}, Para: ${payload.to}`);
    // console.log('[SEND] Payload Detalhado:', JSON.stringify(payload, null, 2)); // Descomente para debug total
    
    const url = `${this.graphApiBaseUrl}/${phoneNumberId}/messages`;
    try {
      await axios.post(url, payload, {
        headers: {
          Authorization: `Bearer ${tenantAccessToken}`,
          'Content-Type': 'application/json',
        },
      });
    } catch (error: any) {
      if (error.response) {
        console.error(
          `[API] Erro ao enviar payload do tipo "${payload.type}":`,
          error.response?.data?.error || error.message,
        );
      } else {
        console.error(
          `[API] Erro ao enviar payload do tipo "${payload.type}":`,
          error.message,
        );
      }
      throw error; // Re-lança o erro
    }
  }
}