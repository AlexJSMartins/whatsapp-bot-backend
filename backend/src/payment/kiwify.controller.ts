// backend/src/payment/kiwify.controller.ts
import { Controller, Post, Body, Query, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { EmailService } from '../email/email.service';

@Controller('webhook/kiwify')
export class KiwifyController {
  private readonly logger = new Logger(KiwifyController.name);

  constructor(
    private prisma: PrismaService,
    private authService: AuthService,
    private emailService: EmailService
  ) {}

  @Post()
  async handleKiwifyWebhook(@Body() body: any, @Query('token') token: string) {
    
    // 1. SEGURANÇA
    if (token !== process.env.KIWIFY_WEBHOOK_TOKEN) {
      throw new BadRequestException('Token de segurança inválido');
    }

    // Debug do Payload (Descomente para ver o conteúdo completo do webhook recebido para a kiwify)
    /* this.logger.log('🕵️ PAYLOAD RECEBIDO DA KIWIFY:');
    console.dir(body, { depth: null, colors: true }); 
    // Usamos console.dir com depth: null para garantir que objetos aninhados não apareçam como [Object] */

    // 2. Extração de Dados
    const orderStatus = body.order_status; // Exemplo: 'paid', 'refunded', 'chargedback'
    const customerEmail = body.Customer.email;
    const customerName = body.Customer.full_name;
    const productId = body.Product?.product_id; // O ID que liga ao  SaaSPlan

    this.logger.log(`🔔 Evento Kiwify: ${orderStatus} para ${customerEmail} (Prod ID: ${productId})`);

    // 3. Verifica/Cria Usuário
    let user = await this.prisma.user.findUnique({
      where: { email: customerEmail },
      include: { tenant: true }
    });

    // --- CENÁRIO A: VENDA NOVA (Cria Usuário) ---
    if (!user && orderStatus === 'paid') {
      this.logger.log('🆕 Novo cliente detectado! Criando conta...');
      const tempPassword = Math.random().toString(36).slice(-8) + 'X1!';
      
      const result = await this.authService.signUpInternal({
        email: customerEmail,
        name: customerName,
        password: tempPassword,
        tenantName: `Empresa de ${customerName.split(' ')[0]}`
      });

      user = await this.prisma.user.findUnique({ 
        where: { id: result.user.id },
        include: { tenant: true }
      });

      // Envia email de boas-vindas
      await this.emailService.sendWelcomeEmail(customerEmail, customerName, tempPassword);
    }

    if (!user) {
      return { status: 'ignored', reason: 'user_not_found_and_not_paid' };
    }

    // --- CENÁRIO B: ATUALIZAÇÃO DE STATUS E PLANO ---
    const tenantId = user.tenantId;
    let newStatus = user.tenant.status;
    let newExpiresAt = user.tenant.expiresAt || new Date();
    
    // Se já venceu, a data base é "agora". Se não venceu, soma ao que já tem.
    if (newExpiresAt < new Date()) newExpiresAt = new Date();

    if (orderStatus === 'paid') {
      newStatus = 'ACTIVE';

      // ============================================================
      // Lógica de atribuição de plano e duração (com base no produto comprado) 
      // Considera que cada produto na Kiwify tem um ID único que mapeia 
      // para um SaaSPlan no nosso sistema.
      // ============================================================
      
      // 1. Busca o plano no banco pelo ID que veio da Kiwify
      const plan = await this.prisma.saaSPlan.findUnique({
        where: { kiwifyProductId: productId }
      });

      if (plan) {
        // 2. Se achou, usa a duração cadastrada no banco
        this.logger.log(`✅ Plano Encontrado: "${plan.name}" (+${plan.durationDays} dias)`);
        
        // Adiciona os dias do plano à data de expiração
        newExpiresAt.setDate(newExpiresAt.getDate() + plan.durationDays);
        
        // Atualiza o plano, E COPIA OS LIMITES DINÂMICOS DO PLANO PARA O CLIENTE
        await this.prisma.tenant.update({
          where: { id: tenantId },
          data: { 
            planType: plan.name,
            maxBots: plan.maxBots,               // Transfere o limite de telefones
            hasAutomation: plan.hasAutomation    // Transfere a permissão do n8n
          }
        });

      } else {
        // 3. Fallback de Segurança (Caso você esqueça de cadastrar o plano no banco)
        this.logger.warn(`⚠️ Plano não cadastrado no banco para o ID: ${productId}. Liberando 30 dias padrão.`);
        newExpiresAt.setMonth(newExpiresAt.getMonth() + 1);
      }
      
      this.logger.log(`🚀 Acesso liberado até ${newExpiresAt.toISOString()}`);

    } else if (orderStatus === 'refunded' || orderStatus === 'chargedback') {
      newStatus = 'BANNED'; // Kill Switch
      this.logger.warn('🚫 Acesso bloqueado (Reembolso/Fraude)');
    }

    // Trata cancelamento de assinatura (não reembolso)
    if (body.Subscription) {
        const subStatus = body.Subscription.status;
        if (subStatus === 'overdue' || subStatus === 'suspended') {
            newStatus = 'OVERDUE';
        } else if (subStatus === 'canceled' && orderStatus !== 'paid') {
            newStatus = 'CANCELED';
        }
    }

    // 4. Salva a atualização final no Tenant
    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        status: newStatus,
        expiresAt: newExpiresAt,
        kiwifyId: body.Subscription?.id || body.order_id
      }
    });

    return { status: 'success' };
  }
}