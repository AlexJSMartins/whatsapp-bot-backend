// backend/src/payment/kiwify.controller.ts
import { Controller, Post, Body, Query, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { EmailService } from '../email/email.service';
import * as bcrypt from 'bcrypt';

@Controller('webhook/kiwify')
export class KiwifyController {
  private readonly logger = new Logger(KiwifyController.name);

  constructor(
    private prisma: PrismaService,
    private authService: AuthService, // Para criar usuário novo se precisar
    private emailService: EmailService
  ) {}

  @Post()
  async handleKiwifyWebhook(@Body() body: any, @Query('token') token: string) {
    
    // 1. SEGURANÇA: Defina um token secreto no seu .env e na URL do Webhook na Kiwify
    // Ex na Kiwify: https://sua-api.com/webhook/kiwify?token=SEU_TOKEN_SECRETO
    if (token !== process.env.KIWIFY_WEBHOOK_TOKEN) {
      throw new BadRequestException('Token de segurança inválido');
    }

    // 2. Extração de Dados
    const orderStatus = body.order_status; // paid, refunded, chargedback...
    const customerEmail = body.Customer.email;
    const customerName = body.Customer.full_name;
    
    // Na Kiwify, o produto vem em body.Product.product_id ou body.Product.product_name
    // Você pode usar isso para decidir se é Mensal, Semestral ou Anual se tiver produtos diferentes
    const productName = body.Product?.product_name || 'Plano Padrão'; 

    this.logger.log(`🔔 Evento Kiwify: ${orderStatus} para ${customerEmail} (${productName})`);

    // 3. Verifica se o usuário já existe
    let user = await this.prisma.user.findUnique({
      where: { email: customerEmail },
      include: { tenant: true }
    });

    // --- CENÁRIO A: VENDA NOVA (Cria Usuário e Tenant) ---
    if (!user && orderStatus === 'paid') {
      this.logger.log('🆕 Novo cliente detectado! Criando conta...');
      
      // Gera senha aleatória
      const tempPassword = Math.random().toString(36).slice(-8) + 'X1!';
      
      // Chama seu serviço de cadastro (adaptado para uso interno)
      // *Nota: Você precisará adaptar seu AuthService para permitir criação interna sem DTO público se ainda não fez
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

      // AQUI: Envie o E-mail com a senha para o cliente (Nodemailer)
      await this.emailService.sendWelcomeEmail(customerEmail, customerName, tempPassword);
    }

    if (!user) {
      // Se não é paid e user não existe, ignora (ex: boleto gerado mas não pago de desconhecido)
      return { status: 'ignored', reason: 'user_not_found_and_not_paid' };
    }

    // --- CENÁRIO B: ATUALIZAÇÃO DE ASSINATURA ---
    const tenantId = user.tenantId;
    let newStatus = user.tenant.status;
    let newExpiresAt = user.tenant.expiresAt || new Date();

    // Lógica de Datas
    const now = new Date();
    if (newExpiresAt < now) newExpiresAt = now; // Se já venceu, começa a contar de agora

    if (orderStatus === 'paid') {
      newStatus = 'ACTIVE';
      
      // Calcula dias baseado no nome do produto ou plano da Kiwify
      // Exemplo simples: Se o nome conter "Anual", dá 365 dias.
      if (productName.toLowerCase().includes('anual')) {
        newExpiresAt.setFullYear(newExpiresAt.getFullYear() + 1);
      } else if (productName.toLowerCase().includes('semestral')) {
        newExpiresAt.setMonth(newExpiresAt.getMonth() + 6);
      } else {
        // Padrão Mensal
        newExpiresAt.setMonth(newExpiresAt.getMonth() + 1);
      }
      
      this.logger.log(`✅ Acesso liberado/renovado até ${newExpiresAt.toISOString()}`);

    } else if (orderStatus === 'refunded' || orderStatus === 'chargedback') {
      newStatus = 'BANNED'; // Bloqueio imediato
      this.logger.warn('🚫 Acesso bloqueado (Reembolso/Fraude)');
    } 
    // Nota: 'waiting_payment' geralmente ignoramos para não bloquear antes da hora em renovações

    // Se a Kiwify mandar status de assinatura (Subscription)
    if (body.Subscription) {
        const subStatus = body.Subscription.status; // active, overdue, suspended, canceled
        if (subStatus === 'overdue' || subStatus === 'suspended') {
            newStatus = 'OVERDUE';
        } else if (subStatus === 'canceled' && orderStatus !== 'paid') {
            // Só cancela se não tiver acabado de pagar
            newStatus = 'CANCELED';
        }
    }

    // 4. Salva no Banco
    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        status: newStatus,
        expiresAt: newExpiresAt,
        planType: productName,
        kiwifyId: body.Subscription?.id || body.order_id
      }
    });

    return { status: 'success' };
  }
}