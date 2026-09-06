//backend/src/asaas/asaas.service.ts

import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class AsaasService {
  private readonly logger = new Logger(AsaasService.name);
  private readonly apiUrl: string;
  private readonly apiKey: string;

  constructor(private configService: ConfigService) {
    this.apiUrl = this.configService.get<string>('ASAAS_API_URL') || 'https://sandbox.asaas.com/api/v3';
    this.apiKey = this.configService.get<string>('ASAAS_API_KEY') || '';

    if (!this.apiKey) {
      this.logger.warn('⚠️ ASAAS_API_KEY não está configurada no .env!');
    }
  }

  private get headers() {
    return {
      access_token: this.apiKey,
      'Content-Type': 'application/json',
    };
  }

  /**
   * 1. Cria um Cliente no Asaas.
   */
  async createCustomer(name: string, email: string, cpfCnpj?: string) {
    try {
      const response = await axios.post(
        `${this.apiUrl}/customers`,
        { name, email, cpfCnpj },
        { headers: this.headers }
      );
      this.logger.log(`👤 Cliente Asaas criado: ${response.data.id}`);
      return response.data;
    } catch (error: any) {
      this.logger.error('Erro ao criar cliente no Asaas', error.response?.data || error.message);
      throw new InternalServerErrorException('Falha ao cadastrar cliente no gateway de pagamento.');
    }
  }

  /**
   * 2. Gera o Token do Cartão de Crédito com Segurança
   */
  async tokenizeCard(customerId: string, customerIp: string, dto: any): Promise<string> {
    try {
      // O formato do front é MM/AAAA. Vamos separar isso.
      const [month, year] = dto.cardExpiry.split('/');

      const payload = {
        customer: customerId,
        customerIP: customerIp,
        creditCard: {
          holderName: dto.cardName,
          number: dto.cardNumber.replace(/\D/g, ''), // Remove caracteres não numéricos
          expiryMonth: month.trim(),
          expiryYear: year.trim(),
          ccv: dto.cardCvv
        }
      };

      const response = await axios.post(`${this.apiUrl}/creditCard/tokenize`, payload, {
        headers: this.headers
      });

      this.logger.log(`🔐 Cartão tokenizado com sucesso para cliente ${customerId}`);
      return response.data.creditCardToken;
    } catch (error: any) {
      this.logger.error("Erro ao tokenizar cartão no Asaas:", error.response?.data);
      throw new InternalServerErrorException("Dados do cartão inválidos ou recusados pelo emissor.");
    }
  }

  /**
   * 3. Cria uma Assinatura vinculada ao Cliente.
   */
  async createSubscription(
    customerId: string, 
    value: number, 
    cycle: 'MONTHLY' | 'YEARLY' | 'SEMIANNUALLY', 
    externalReference: string,
    description: string,
    billingType: 'PIX' | 'CREDIT_CARD' | 'BOLETO',
    creditCardInfo?: {
      creditCardToken: string;
      holderName: string;
      holderEmail: string;
      holderCpfCnpj: string;
      holderPostalCode: string;
      holderAddressNumber: string;
      holderPhone: string;
    }
  ) {
    try {
      // 1. Força a data para o Fuso Horário de Brasília (UTC-3)
      const brazilTime = new Date(new Date().getTime() - 3 * 3600 * 1000);
      const nextDueDate = new Date(brazilTime);
      
      // Se for PIX ou Boleto, damos 1 dia para pagar. Cartão cobra HOJE.
      if (billingType !== 'CREDIT_CARD') {
        nextDueDate.setDate(nextDueDate.getDate() + 1);
      }

      // Extrai apenas a string YYYY-MM-DD
      const nextDueDateString = nextDueDate.toISOString().split('T')[0];

      // Monta o payload básico
      const payload: any = {
        customer: customerId,
        billingType: billingType,
        value: value,
        nextDueDate: nextDueDateString, // Usa a data corrigida aqui!
        cycle: cycle,
        description: description,
        externalReference: externalReference 
      };

      if (billingType === 'CREDIT_CARD' && creditCardInfo) {
        payload.creditCardToken = creditCardInfo.creditCardToken;
        payload.creditCardHolderInfo = {
          name: creditCardInfo.holderName,
          email: creditCardInfo.holderEmail,
          cpfCnpj: creditCardInfo.holderCpfCnpj,
          postalCode: creditCardInfo.holderPostalCode,
          addressNumber: creditCardInfo.holderAddressNumber,
          phone: creditCardInfo.holderPhone,
        };
      }

      const response = await axios.post(
        `${this.apiUrl}/subscriptions`,
        payload,
        { headers: this.headers }
      );
      
      this.logger.log(`💳 Assinatura Asaas gerada (${billingType}): ${response.data.id}`);
      return response.data;
    } catch (error: any) {
      this.logger.error('Erro ao criar assinatura no Asaas', error.response?.data || error.message);
      throw new InternalServerErrorException('Falha ao gerar cobrança da assinatura.');
    }
  }

  /**
   * 4. Busca o QR Code do PIX ou Boleto gerado pela assinatura
   */
  async getSubscriptionPaymentInfo(subscriptionId: string) {
    try {
      // Busca as cobranças geradas por essa assinatura
      const paymentsRes = await axios.get(
        `${this.apiUrl}/payments?subscription=${subscriptionId}`, 
        { headers: this.headers }
      );
      
      const payments = paymentsRes.data.data;
      if (!payments || payments.length === 0) return null;
      
      const firstPaymentId = payments[0].id;
      let encodedImage = null;
      let payload = null;

      // Se for PIX, bate na rota de QR Code do Asaas
      if (payments[0].billingType === 'PIX') {
         const pixRes = await axios.get(
           `${this.apiUrl}/payments/${firstPaymentId}/pixQrCode`, 
           { headers: this.headers }
         );
         encodedImage = pixRes.data.encodedImage; // Base64 da imagem
         payload = pixRes.data.payload; // Chave Copia e Cola
      }

      return {
         paymentId: firstPaymentId,
         invoiceUrl: payments[0].invoiceUrl,
         bankSlipUrl: payments[0].bankSlipUrl, // URL do Boleto PDF
         encodedImage,
         payload
      };
    } catch (error: any) {
      this.logger.error('Erro ao buscar QR Code/Boleto no Asaas:', error.message);
      return null;
    }
  }
}