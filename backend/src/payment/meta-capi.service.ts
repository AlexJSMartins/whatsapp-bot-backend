// backend/src/payment/meta-capi.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as crypto from 'crypto';

@Injectable()
export class MetaCapiService {
  private readonly logger = new Logger(MetaCapiService.name);
  private readonly pixelId: string;
  private readonly accessToken: string;

  constructor(private configService: ConfigService) {
    this.pixelId = this.configService.get<string>('META_PIXEL_ID') || '';
    this.accessToken = this.configService.get<string>('META_CAPI_TOKEN') || '';
  }

  // A Meta exige que e-mail/telefone sejam enviados em hash SHA-256
  private hashData(data: string): string {
    if (!data) return '';
    return crypto.createHash('sha256').update(data.trim().toLowerCase()).digest('hex');
  }

  async sendPurchaseEvent(email: string, value: number, currency: string = 'BRL', eventId: string) {
    if (!this.pixelId || !this.accessToken) {
      this.logger.warn('⚠️ Credenciais da Meta CAPI não configuradas no .env. Evento ignorado.');
      return;
    }

    const url = `https://graph.facebook.com/v19.0/${this.pixelId}/events`;

    const payload = {
      
      data: [
        {
          event_name: 'Purchase',
          event_time: Math.floor(Date.now() / 1000), // Timestamp em segundos
          action_source: 'website',
          event_id: eventId, // ID único da transação (usado para desduplicação se o front-end também disparar)
          user_data: {
            em: [this.hashData(email)], 
          },
          custom_data: {
            currency: currency,
            value: value,
          },
        },
      ],
    };

    try {
      await axios.post(url, payload, {
        params: { access_token: this.accessToken },
      });
      //this.logger.log(`🎯 Meta CAPI: Evento 'Purchase' (R$ ${value}) enviado com sucesso! EventID: ${eventId}`);
    } catch (error: any) {
      this.logger.error(`❌ Erro na Meta CAPI: ${error.response?.data?.error?.message || error.message}`);
    }
  }
}