// backend/src/utils/whatsapp/whatsapp.service.ts
import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { MediaUrlResponse } from '../bot.types';
import FormData from 'form-data';
import { Readable } from 'stream';
import ffmpeg from 'fluent-ffmpeg';
import * as ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import * as fs from 'fs';
import * as tmp from 'tmp-promise';
import * as path from 'path';

// Isso diz para a biblioteca onde está o executável (seja Windows ou Linux)
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

interface MetaMediaUploadResponse {
  id: string;
}

@Injectable()
export class WhatsappService {
  // Logger específico para este serviço, para facilitar a identificação nos logs
  private readonly logger = new Logger(WhatsappService.name);
  private readonly graphApiBaseUrl: string;

  constructor(private readonly configService: ConfigService) {
    const apiVersion = this.configService.get<string>('META_API_VERSION');

    if (!apiVersion) {
      throw new InternalServerErrorException(
        'META_API_VERSION não está definida no .env',
      );
    }

    this.graphApiBaseUrl = `https://graph.facebook.com/${apiVersion}`;
  }
  // =======================================================
  // FUNÇÕES DE ENVIO DE MENSAGENS
  // =======================================================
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
    /* console.log(
      `[API] Mensagem do tipo "text" enviada para ${to} de (${phoneNumberId})!`,
    ); */
  }

  // Envio de mensagem de imagem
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
   /*  console.log(
      `[API] Mensagem do tipo "image" enviada para ${to} de (${phoneNumberId})!`,
    ); */
  }
  // Envio de mensagem de áudio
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
    /* console.log(
      `[API] Mensagem do tipo "audio" enviada para ${to} de (${phoneNumberId})!`,
    ); */
  }
  // Envio de mensagem de documento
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
    /* console.log(
      `[API] Mensagem do tipo "document" enviada para ${to} de (${phoneNumberId})!`,
    ); */
  }

  // Envio de mensagem de vídeo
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
    /* console.log(
      `[API] Mensagem do tipo "video" enviada para ${to} de (${phoneNumberId})!`,
    ); */
  }

  // Envio de mensagem interativa do tipo lista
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
    /* console.log(
      `[API] Mensagem do tipo "interactive" (lista) enviada para ${to} de (${phoneNumberId})!`,
    ); */
  }

  // Envio de mensagem de template (modelo)
  async sendTemplateMessageDynamic(
    to: string,
    templateName: string,
    language: string,
    parameters: { type: "text"; text: string }[] = [],
    accessToken: string,
    phoneNumberId: string,
  ) {
    const url = `${this.graphApiBaseUrl}/${phoneNumberId}/messages`;

    const payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: templateName,
        language: { code: language },
        components: [
          {
            type: 'body',
            parameters,
          },
        ],
      },
    };

    try {
      const { data } = await axios.post(url, payload, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      this.logger.log(
        `Template "${templateName}" enviado para ${to}`,
      );

      return data;
    } catch (error: any) {
      const metaError = error?.response?.data?.error;

      const errorMessage = metaError
        ? `Meta API Error: ${metaError.message} | type=${metaError.type} | code=${metaError.code}`
        : error.message || 'Erro desconhecido ao enviar template';

      this.logger.error(
        `[WhatsappService] Erro ao enviar template`,
        JSON.stringify(metaError || error),
      );

      throw new InternalServerErrorException(errorMessage);
    }
  }

  // =======================================================
  // FUNÇÕES DE CONVERSÃO E COMPRESSÃO (NOVAS)
  // =======================================================

  private async convertAudioToOggOpus(buffer: Buffer): Promise<string> {
    return new Promise(async (resolve, reject) => {
      try {
        const inputTemp = await tmp.file({ postfix: '.tmp' });
        await fs.promises.writeFile(inputTemp.path, buffer);
        const outputTemp = await tmp.file({ postfix: '.ogg' });

        ffmpeg(inputTemp.path)
          .toFormat('ogg')
          .audioCodec('libopus')
          .on('error', (err) => { reject(err); inputTemp.cleanup(); })
          .on('end', () => { inputTemp.cleanup(); resolve(outputTemp.path); })
          .save(outputTemp.path);
      } catch (error) { reject(error); }
    });
  }

  // --- NOVO: COMPRESSOR DE IMAGEM ---
  private async compressImage(buffer: Buffer): Promise<string> {
    return new Promise(async (resolve, reject) => {
      try {
        const inputTemp = await tmp.file({ postfix: '.tmp' });
        await fs.promises.writeFile(inputTemp.path, buffer);
        const outputTemp = await tmp.file({ postfix: '.jpg' }); // Converte para JPG (ocupa menos espaço)

        ffmpeg(inputTemp.path)
          .outputOptions('-q:v 15') // Qualidade variável (quanto maior o numero, menor a qualidade/tamanho no ffmpeg images)
          // Se 15 ainda for grande, aumente para 20 ou 25
          .on('error', (err) => { reject(err); inputTemp.cleanup(); })
          .on('end', () => {
            //console.log('[Compress] Imagem comprimida com sucesso.');
            inputTemp.cleanup();
            resolve(outputTemp.path);
          })
          .save(outputTemp.path);
      } catch (error) { reject(error); }
    });
  }

  // --- NOVO: COMPRESSOR DE VÍDEO ---
  private async compressVideo(buffer: Buffer): Promise<string> {
    return new Promise(async (resolve, reject) => {
      try {
        const inputTemp = await tmp.file({ postfix: '.mp4' });
        await fs.promises.writeFile(inputTemp.path, buffer);
        const outputTemp = await tmp.file({ postfix: '.mp4' });

        ffmpeg(inputTemp.path)
          .videoCodec('libx264')
          .outputOptions('-crf 28') // CRF controla qualidade (23 é padrão, 28 comprime bem mais)
          .outputOptions('-preset fast')
          .on('error', (err) => { reject(err); inputTemp.cleanup(); })
          .on('end', () => {
            //console.log('[Compress] Vídeo comprimido com sucesso.');
            inputTemp.cleanup();
            resolve(outputTemp.path);
          })
          .save(outputTemp.path);
      } catch (error) { reject(error); }
    });
  }

  // =======================================================
  // UPLOAD MEDIA TO META (ATUALIZADO PARA COMPRIMIR)
  // =======================================================

  async uploadMediaToMeta(
    file: Express.Multer.File, // ou o objeto mock que criamos
    phoneNumberId: string,
    tenantAccessToken: string,
  ): Promise<string> {
    const url = `${this.graphApiBaseUrl}/${phoneNumberId}/media`;
    const form = new FormData();

    form.append('messaging_product', 'whatsapp');

    // 1. DETECÇÃO DE TIPO E TAMANHO
    const isAudio = file.mimetype.includes('audio') ||
      file.mimetype.includes('application/ogg');
    const isImage = file.mimetype.includes('image');
    const isVideo = file.mimetype.includes('video');


    // Tamanho em Bytes (5MB = 5 * 1024 * 1024 = 5242880)
    const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
    const MAX_VIDEO_SIZE = 16 * 1024 * 1024;

    try {
      let finalFilePath: string | null = null;
      let finalContentType = file.mimetype;
      let finalFilename = file.originalname;

      // CASO 1: ÁUDIO (Sempre converte para Nota de Voz)
      if (isAudio) {
        //console.log(`[Upload] Processando áudio...`);
        finalFilePath = await this.convertAudioToOggOpus(file.buffer);
        finalContentType = 'audio/ogg';
        finalFilename = 'audio-converted.ogg';

      }

      // CASO 2: IMAGEM (Comprime se for > 5MB)
      else if (isImage && file.size > MAX_IMAGE_SIZE) {
        //console.log(`[Upload] Imagem muito grande (${(file.size / 1024 / 1024).toFixed(2)}MB). Comprimindo...`);
        finalFilePath = await this.compressImage(file.buffer);
        finalContentType = 'image/jpeg'; // Sempre vira JPG
        finalFilename = 'image-compressed.jpg';
      }

      // CASO 3: VÍDEO (Comprime se for > 16MB)
      else if (isVideo && file.size > MAX_VIDEO_SIZE) {
        //console.log(`[Upload] Vídeo muito grande (${(file.size / 1024 / 1024).toFixed(2)}MB). Comprimindo...`);
        finalFilePath = await this.compressVideo(file.buffer);
        finalContentType = 'video/mp4';
        finalFilename = 'video-compressed.mp4';
      }

      // PREPARAÇÃO DO STREAM
      if (finalFilePath) {
        // Se houve conversão/compressão, lê do arquivo temporário
        const convertedFileStream = fs.createReadStream(finalFilePath);
        form.append('file', convertedFileStream, {
          filename: finalFilename,
          contentType: finalContentType,
        });
      } else {
        // Caso contrário, usa o buffer original
        const fileStream = Readable.from(file.buffer);
        form.append('file', fileStream, {
          filename: file.originalname,
          contentType: file.mimetype,
        });
      }

      // ENVIO PARA A API
      const response = await axios.post<MetaMediaUploadResponse>(url, form, {
        headers: {
          ...form.getHeaders(),
          Authorization: `Bearer ${tenantAccessToken}`,
        },
      });

      if (response.data && response.data.id) {
        return response.data.id;
      }
      throw new Error('Falha ao obter ID de mídia da Meta');

    } catch (error: any) {
      console.error(
        `[API] Erro ao fazer upload da mídia para Meta:`,
        error.response?.data || error.message,
      );
      throw new InternalServerErrorException('Falha no upload para Meta');
    }
  }

  // =======================================================
  // ENVIO DE MENSAGENS POR ID DE MÍDIA (NOVAS)
  // =======================================================

  // Envio de mensagem de imagem por ID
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
   /*  console.log(
      `[API] Mensagem do tipo "image" (por ID) enviada para ${to}!`,
    ); */
  }
  // Envio de mensagem de áudio por ID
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
    /* // LOG ADICIONADO
    console.log(
      `[API] Mensagem do tipo "audio" (por ID) enviada para ${to}!`,
    ); */
  }

  // Envio de mensagem de documento por ID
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
    /* // LOG ADICIONADO
    console.log(
      `[API] Mensagem do tipo "document" (por ID) enviada para ${to}!`,
    ); */
  }

  // Envio de mensagem de vídeo por ID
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
   /*  // LOG ADICIONADO
    console.log(
      `[API] Mensagem do tipo "video" (por ID) enviada para ${to}!`,
    ); */
  }



  // =======================================================
  // OUTRAS FUNÇÕES AUXILIARES
  // =======================================================

  // Método para marcar uma mensagem como lida, com opção de delay
  async markMessageAsRead(
    messageId: string,
    tenantAccessToken: string,
    phoneNumberId: string,
    delayMs: number = 0,
  ): Promise<void> {

    // Se foi passado um delay, aguarda antes de enviar
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    const payload = {
      messaging_product: 'whatsapp',
      status: 'read',
      message_id: messageId,
    };
    try {
      await this.sendMessagePayload(payload, tenantAccessToken, phoneNumberId);
      //console.log(`[API] Mensagem ${messageId} marcada como lida.`);
    } catch (error: any) {
      console.warn(
        `[API] Falha ao marcar mensagem ${messageId} como lida:`,
        error.response?.data || error.message,
      );
    }
  }
  // Método para obter o status de uma mensagem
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
  // Método para baixar um arquivo de mídia usando a URL fornecida pela API da Meta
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
        //console.error(`Erro ao baixar mídia da URL ${mediaUrl}:`, error.message);
      }
      throw new Error('Falha ao baixar mídia.');
    }
  }

  // --- MÉTODO INTERNO (PRIVADO) ---

  // Este método centraliza o envio de mensagens para a API da Meta, 
  // e é usado por todos os métodos de envio de mensagens. 
  // Assim, se quisermos adicionar logs ou tratamento de erros específico, 
  // fazemos aqui uma vez só.
  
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

    const logType = payload.type || payload.status || 'unknown';
    //console.log(`[SEND] Enviando Payload tipo: ${logType}, Para: ${payload.to || 'API'}`);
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