//backend/src/payment/checkout.service.ts
import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AsaasService } from '../asaas/asaas.service';
import { ProcessCheckoutDto } from './dto/process-checkout.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class CheckoutService {
  constructor(
    private prisma: PrismaService,
    private asaasService: AsaasService
  ) { }

  async handleNewCheckout(dto: ProcessCheckoutDto) {
    // 1. VERIFICA SE O E-MAIL JÁ EXISTE NO BANCO
    const userExists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (userExists) {
      throw new ConflictException('Este e-mail já está cadastrado. Faça login para fazer upgrade.');
    }

    const plan = await this.prisma.saaSPlan.findUnique({ where: { id: dto.planId } });
    if (!plan) throw new NotFoundException('O plano selecionado não existe.');

    // 2. CRIA O CLIENTE NO ASAAS
    const asaasCustomer = await this.asaasService.createCustomer(dto.name, dto.email, dto.cpfCnpj);

    // 3. CRIA O TENANT E USUÁRIO NO BANCO DE DADOS (AGUARDANDO PAGAMENTO)
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const newTenant = await this.prisma.tenant.create({
      data: {
        name: dto.tenantName,
        status: 'PENDING_PAYMENT',
        planType: plan.name,
        asaasCustomerId: asaasCustomer.id,
        users: {
          create: {
            name: dto.name,
            email: dto.email,
            passwordHash: passwordHash
          }
        }
      }
    });

    const externalReferenceData = JSON.stringify({
      tenantId: newTenant.id,
      planId: plan.id
    });

    // ========================================================
    // 4. TENTA COBRAR NO ASAAS (INÍCIO DA ZONA DE PERIGO)
    // ========================================================
    try {
      let creditCardToken: string | undefined = undefined;
      let creditCardData: any = undefined;

      if (dto.billingType === 'CREDIT_CARD') {
        if (!dto.cardNumber || !dto.cardExpiry || !dto.cardCvv) {
          throw new BadRequestException('Dados do cartão de crédito incompletos.');
        }

        creditCardToken = await this.asaasService.tokenizeCard(
          asaasCustomer.id, 
          "192.168.0.1", 
          dto
        );
        
        creditCardData = {
          creditCardToken: creditCardToken,
          holderName: dto.cardName,
          holderEmail: dto.email,
          holderCpfCnpj: dto.cpfCnpj,
          holderPostalCode: dto.postalCode,
          holderAddressNumber: dto.addressNumber,
          holderPhone: dto.phone,
        };
      }

      const billingCycle = plan.durationDays === 365 ? 'YEARLY' : 'MONTHLY';

      const subscription = await this.asaasService.createSubscription(
        asaasCustomer.id,
        Number(plan.price),
        billingCycle,
        externalReferenceData,
        `Assinatura SaaS - ${plan.name}`,
        dto.billingType, 
        creditCardData   
      );

      // Atualizamos o banco com o ID da assinatura
      await this.prisma.tenant.update({
        where: { id: newTenant.id },
        data: { asaasSubscriptionId: subscription.id }
      });

      // ========================================================
      // 5. BUSCA O QR CODE OU BOLETO SE NÃO FOR CARTÃO
      // ========================================================
      let paymentInfoData: any = {
        subscriptionId: subscription.id,
        status: subscription.status
      };

      if (dto.billingType === 'PIX' || dto.billingType === 'BOLETO') {
        // Dá um "respiro" de 1.5s para os servidores do Asaas gerarem a cobrança vinculada
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // REQUISITO: Você precisa ter adicionado a função getSubscriptionPaymentInfo no AsaasService!
        const info = await this.asaasService.getSubscriptionPaymentInfo(subscription.id);
        
        if (info) {
          paymentInfoData.invoiceUrl = info.invoiceUrl;
          
          if (dto.billingType === 'PIX' && info.encodedImage) {
            paymentInfoData.pix = {
              encodedImage: info.encodedImage,
              payload: info.payload
            };
          } else if (dto.billingType === 'BOLETO') {
            paymentInfoData.boletoUrl = info.bankSlipUrl || info.invoiceUrl;
          }
        }
      }

      return {
        success: true,
        message: 'Checkout processado com sucesso',
        paymentInfo: paymentInfoData
      };

    } catch (error: any) {
      // ========================================================
      // 🚨 ROLLBACK! O CARTÃO RECUSOU OU O ASAAS DEU ERRO 🚨
      // ========================================================
      // Limpa a sujeira do banco de dados para liberar o e-mail do lead!
      await this.prisma.user.deleteMany({ where: { tenantId: newTenant.id } });
      await this.prisma.tenant.delete({ where: { id: newTenant.id } });

      // Joga o erro de volta para o Frontend mostrar no Toast
      throw new BadRequestException(error.message || 'O pagamento foi recusado pela operadora.');
    }
  }
}