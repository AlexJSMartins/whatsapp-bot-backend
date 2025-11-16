// src/utils/bot.types.ts

export interface MessagePart {
  type: 'text' | 'image' | 'document' | 'audio' | 'video';
  text: string;
  mediaUrl?: string; // URL pública (para o painel)
  mimeType?: string; // (Ex: 'audio/ogg')
  rawData?: string; // Base64 do arquivo (para enviar ao Gemini)
  raw?: any;
  timestamp?: string;
  status?: 'pending' | 'sent' | 'delivered' | 'failed';
}

export interface MediaUrlResponse {
    url: string;
    mime_type: string;
    sha256: string;
    file_size: number;
    id: string;
    messaging_product: string;
}