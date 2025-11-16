import { Controller, Get, Post, Body, Query, Res, Param } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import express from 'express';
import { PrismaService } from 'src/prisma/prisma.service';

@Controller('webhook')
export class WebhookController {
  // Remova a propriedade 'metaVerifyToken', não é mais necessária aqui
  
  constructor(
    private readonly webhookService: WebhookService,
    private prisma: PrismaService,
  ) {}

  /**
   * Rota GET /webhook/:phoneNumberId
   */
  @Get(':phoneNumberId')
  async verifyWebhook(
    @Param('phoneNumberId') phoneNumberId: string,
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: express.Response,
  ) {
    console.log(`Verificação recebida para o Phone ID: ${phoneNumberId}`);

    try {
      // 7. Busque o Tenant PELO ID do telefone vindo da URL
      const tenant = await this.prisma.tenant.findUnique({
        where: { phoneNumberId: phoneNumberId },
      });

      // 8. Compare o token da URL com o token do BANCO
      if (
        mode === 'subscribe' &&
        tenant &&
        token === tenant.metaVerifyToken // <--- O erro aqui vai sumir no Passo 2
      ) {
        console.log(`Webhook verificado com sucesso para ${phoneNumberId}!`);
        res.status(200).send(challenge);
      } else {
        console.error(
          `Falha na verificação para ${phoneNumberId}. Tokens não correspondem ou tenant não encontrado.`,
        );
        res.sendStatus(403);
      }
    } catch (error) {
      console.error('Erro ao verificar webhook:', error);
      res.sendStatus(500);
    }
  }

  /**
   * Rota POST /webhook
   */
  @Post(':phoneNumberId')
  async handleWebhookEvent(
    @Body() body: any,
    @Res() res: express.Response,
  ) {
    res.sendStatus(200);

    try {
      await this.webhookService.processWebhookEvent(body);
    } catch (error) {
      console.error(
        'Erro grave ao processar o webhook (fora do fluxo principal):',
        error,
      );
    }
  }
}