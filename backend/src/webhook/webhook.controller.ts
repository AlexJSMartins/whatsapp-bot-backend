import { Controller, Get, Post, Body, Query, Res, HttpStatus, } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import type { Response } from 'express';

@Controller('webhook')
export class WebhookController {
  
  constructor(
    private readonly webhookService: WebhookService,
    // PrismaService removido daqui, pois a verificação agora é estática (App Level)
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
    // Defina uma senha forte no seu .env, ex: META_VERIFY_TOKEN=senha-secreta-do-alex
    const MY_TOKEN = process.env.META_VERIFY_TOKEN || 'senha-padrao-dev';

    console.log(`[Webhook] Tentativa de verificação recebida. Token: ${token}`);

    if (mode === 'subscribe' && token === MY_TOKEN) {
      console.log('[Webhook] ✅ URL Verificada com sucesso pela Meta!');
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
}