// backend/src/webhook/webhook.controller.ts
import { Controller, Get, Post, Body, Query, Res, HttpStatus, Headers, HttpCode, UnauthorizedException, Logger } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import type { Response } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import { ConfigService } from 'node_modules/@nestjs/config';

@Controller('webhook')
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(
    private readonly webhookService: WebhookService,
    private prisma: PrismaService,
    private configService: ConfigService,
    
  ) {}

  /**
   * 1. Rota GET /webhook/meta (VERIFICAÇÃO)
   * Essa rota serve apenas para o Painel da Meta confirmar que seu servidor existe.
   * Você configura isso UMA VEZ no painel do App.
   */
  @Get('meta')
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: Response,
  ) {
    // Defina uma senha forte no seu .env, ex: META_VERIFY_TOKEN=senha-super-secreta-123
    const MY_TOKEN = process.env.META_VERIFY_TOKEN || 'senha-padrao-dev';

   

    if (mode === 'subscribe' && token === MY_TOKEN) {
      //console.log('[Webhook] ✅ URL Verificada com sucesso pela Meta!');
      return res.status(HttpStatus.OK).send(challenge);
    } 
    
    console.error('[Webhook] ❌ Falha na verificação. Token incorreto.');
    return res.status(HttpStatus.FORBIDDEN).send();
  }

  /**
   * 2. Rota POST /webhook/meta (RECEBIMENTO DE MENSAGENS)
   * A Meta vai mandar TUDO para cá: mensagens de todos os clientes, status, etc.
   */
  @Post('meta')
  async handleWebhookEvent(
    @Body() body: any,
    @Res() res: Response,
  ) {
    // 1. Regra de Ouro da Meta: Responda 200 OK imediatamente!
    // Se você demorar processando, a Meta acha que deu erro e reenvia a mensagem.
    res.sendStatus(HttpStatus.OK);

    try {
      // 2. Manda para o Service processar em segundo plano
      // O Service que vai ler o JSON, achar o 'phone_number_id' e descobrir o Tenant.
      await this.webhookService.processWebhookEvent(body);
    } catch (error) {
      console.error(
        'Erro grave ao processar o webhook (fora do fluxo principal):',
        error,
      );
    }
  }


  // ========================================================
  // NOVA ROTA: OUVINTE DE PAGAMENTOS DO ASAAS
  // ========================================================
  @Post('asaas')
  @HttpCode(200) // Força o retorno de Sucesso para o Asaas não bloquear a fila
  async handleAsaasWebhook(
    @Headers('asaas-access-token') token: string,
    @Body() body: any
  ) {
    // 1. Validação de Segurança (Blindagem da rota)
    const expectedToken = this.configService.get<string>('ASAAS_WEBHOOK_TOKEN');
    if (!expectedToken || token !== expectedToken) {
      this.logger.warn('Tentativa de acesso não autorizado ao Webhook do Asaas');
      throw new UnauthorizedException('Token de webhook inválido');
    }

    const { event, payment } = body;
    this.logger.log(`🔔 Recebido evento do Asaas: ${event}`);

    // 2. Processa apenas se o pagamento foi CONFIRMADO (Dinheiro na conta)
    if (event === 'PAYMENT_RECEIVED' || event === 'PAYMENT_CONFIRMED') {
      if (!payment || !payment.externalReference) {
        this.logger.warn('Pagamento sem externalReference ignorado.');
        return { received: true };
      }

      try {
        // 3. Decodifica o JSON mágico que mandamos na hora do Checkout
        const referenceData = JSON.parse(payment.externalReference);
        const { tenantId, planId } = referenceData;

        // 4. Busca as informações do plano no Banco (para saber os limites e duração)
        const plan = await this.prisma.saaSPlan.findUnique({ where: { id: planId } });
        if (!plan) {
           this.logger.error(`Plano não encontrado no banco: ${planId}`);
           return { received: true };
        }

        // 5. Calcula a data de expiração (Ex: Hoje + 365 dias)
        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + plan.durationDays);

        // 6. ATIVA O CLIENTE NO BANCO DE DADOS! 🚀
        await this.prisma.tenant.update({
          where: { id: tenantId },
          data: {
            status: 'ACTIVE',
            expiresAt: expirationDate,
            maxBots: plan.maxBots,
            hasAutomation: plan.hasAutomation,
            planType: plan.name
          }
        });

        this.logger.log(`✅ SUCESSO! Tenant ${tenantId} ativado. Expira em: ${expirationDate.toISOString()}`);

      } catch (err) {
        this.logger.error('Erro ao processar ativação do Asaas:', err);
      }
    }

    // 7. Processa Cancelamentos ou Estornos (Kill Switch)
    if (event === 'PAYMENT_REFUNDED' || event === 'PAYMENT_CHARGEBACK_REQUESTED') {
      try {
        const referenceData = JSON.parse(payment.externalReference);
        await this.prisma.tenant.update({
          where: { id: referenceData.tenantId },
          data: { status: 'BANNED' } // Corta o acesso do cliente na hora
        });
        this.logger.warn(`🚫 Tenant ${referenceData.tenantId} bloqueado devido a estorno ou chargeback.`);
      } catch (e) {
        this.logger.error('Erro ao processar estorno:', e);
      }
    }

    // Retorna { received: true } para o Asaas dar a notificação como concluída
    return { received: true };
  }
}