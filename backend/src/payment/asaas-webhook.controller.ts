import { Controller, Post, Body, Headers, UnauthorizedException, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { MetaCapiService } from './meta-capi.service';

@Controller('webhook/asaas')
export class AsaasWebhookController {
  private readonly logger = new Logger(AsaasWebhookController.name);

  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private metaCapiService: MetaCapiService
  ) {}

  @Post()
  async handleAsaasWebhook(
    @Body() body: any,
    @Headers('asaas-access-token') asaasToken: string
  ) {
    // 1. SEGURANÇA: Validar se a requisição realmente veio do Asaas
    if (asaasToken !== process.env.ASAAS_WEBHOOK_TOKEN) {
      this.logger.warn('Tentativa de acesso não autorizado ao webhook do Asaas.');
      throw new UnauthorizedException('Token de webhook inválido.');
    }

    const event = body.event;
    const payment = body.payment;

    if (!payment) return { status: 'ignored', reason: 'no_payment_data' };

    this.logger.log(`🔔 Evento Asaas: ${event} para cliente ${payment.customer}`);

    // 2. EXTRAIR A REFERÊNCIA QUE ENVIAMOS NO CHECKOUT
    let externalData: any = {};
    try {
      if (payment.externalReference) {
         externalData = JSON.parse(payment.externalReference);
      }
    } catch (e) {
      this.logger.warn('Falha ao fazer parse do externalReference');
    }

    const tenantId = externalData.tenantId;
    const planId = externalData.planId;

    if (!tenantId || !planId) {
       return { status: 'ignored', reason: 'no_tenant_or_plan_reference' };
    }

    const tenant = await this.prisma.tenant.findUnique({
       where: { id: tenantId },
       include: { users: true }
    });

    if (!tenant) throw new BadRequestException('Tenant não encontrado.');

    // 3. TRATAR OS EVENTOS FINANCEIROS
    if (event === 'PAYMENT_RECEIVED' || event === 'PAYMENT_CONFIRMED') {
       // O cliente pagou! Vamos calcular a expiração e liberar o acesso.
       let newExpiresAt = tenant.expiresAt || new Date();
       if (newExpiresAt < new Date()) newExpiresAt = new Date();

       const plan = await this.prisma.saaSPlan.findUnique({ where: { id: planId } });

       if (plan) {
          // Adiciona os dias do plano
          newExpiresAt.setDate(newExpiresAt.getDate() + plan.durationDays);

          await this.prisma.tenant.update({
             where: { id: tenantId },
             data: {
                status: 'ACTIVE',
                expiresAt: newExpiresAt,
                planType: plan.name,
                maxBots: plan.maxBots,
                hasAutomation: plan.hasAutomation
             }
          });

          this.logger.log(`🚀 Acesso liberado para a empresa ${tenant.name} até ${newExpiresAt.toISOString()}`);
          
          // Envia o e-mail (usando o primeiro usuário do array, que é o dono da conta)
          const mainUser = tenant.users[0];
          if (mainUser) {
             // Como a senha foi definida no front-end, podemos apenas enviar uma mensagem genérica de boas-vindas
             await this.emailService.sendWelcomeEmail(mainUser.email, mainUser.name, 'A senha que você cadastrou no momento da compra');


          //DISPARO PARA A API DE CONVERSÕES DA META (CAPI)
         // Usamos o ID do pagamento do Asaas (payment.id) como event_id único.
         await this.metaCapiService.sendPurchaseEvent(
           mainUser.email,
           Number(plan.price),
           'BRL',
           payment.id 
         );
      }

       } else {
          this.logger.error(`Plano com ID ${planId} não encontrado ao confirmar pagamento.`);
       }

    } else if (event === 'PAYMENT_REFUNDED' || event === 'PAYMENT_DELETED' || event === 'PAYMENT_CHARGEBACK_REQUESTED') {
       // Reembolso ou Fraude -> Bloqueio Kill Switch
       await this.prisma.tenant.update({
          where: { id: tenantId },
          data: { status: 'BANNED' }
       });
       this.logger.warn(`🚫 Acesso bloqueado (Reembolso/Estorno) para a empresa ${tenant.name}`);

    } else if (event === 'PAYMENT_OVERDUE') {
       // Vencido
       await this.prisma.tenant.update({
          where: { id: tenantId },
          data: { status: 'OVERDUE' }
       });
       this.logger.warn(`⚠️ Pagamento atrasado. Status atualizado para OVERDUE (Empresa: ${tenant.name})`);
    }

    // Retorna 200 OK para o Asaas parar de reenviar o webhook
    return { success: true };
  }
}