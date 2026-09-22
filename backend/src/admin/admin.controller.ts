// backend/src/admin/admin.controller.ts
import { Body, Controller, Get, Headers, NotFoundException, Param, Patch, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service'; 

import { randomUUID } from 'crypto';
import { PrintersService } from 'src/printers/printers.service';


@Controller('admin')
export class AdminController {
  constructor(
    private prisma: PrismaService, 
    private printersService: PrintersService) 
    {}

  // A validação de segurança fica aqui dentro!
  private validateAdmin(secret: string) {
    if (secret !== process.env.ADMIN_SECRET_KEY) {
      throw new UnauthorizedException('Acesso negado: Chave Mestra inválida');
    }
  }

  @Get('customers')
  async getAllCustomers(@Headers('painel-adm') secret: string) {
    // 1. Barreira de segurança (Exige a senha do front)
    this.validateAdmin(secret);

    // 2. Busca todos os usuários
    const customers = await this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        tenant: {
          select: {
            id: true,
            name: true,
            status: true,
            planType: true,
            expiresAt: true,
            kiwifyId: true,
            // Configurações de IA que o admin pode visualizar
            geminiPromptTemplate: true,
            webhookUrl: true,
            geminiApiKey: true,
            apiKey: true, // A Chave Mestra do cliente (para copiar pro n8n)
            n8nWebhookToken: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return customers;
  }

  @Patch('customers/:tenantId/add-days')
  async addDaysToCustomer(
    @Param('tenantId') tenantId: string,
    @Body('days') days: number,
    @Headers('painel-adm') secret: string
  ) {
    this.validateAdmin(secret);

    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Empresa não encontrada');

    let currentExpiresAt = tenant.expiresAt || new Date();
    // Se estiver vencido, começa a contar de hoje
    if (currentExpiresAt < new Date()) currentExpiresAt = new Date();

    // Soma os dias solicitados
    currentExpiresAt.setDate(currentExpiresAt.getDate() + days);

    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: { expiresAt: currentExpiresAt, status: 'ACTIVE' } // Se adicionou dias, ativa a conta
    });
  }

  @Patch('customers/:tenantId/status')
  async changeCustomerStatus(
    @Param('tenantId') tenantId: string,
    @Body('status') status: string,
    @Headers('painel-adm') secret: string
  ) {
    this.validateAdmin(secret);
    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: { status }
    });
  }

  // =======================================================
  // ROTA: EDITAR CONFIGURAÇÕES DE IA DE UM CLIENTE
  // =======================================================
  @Patch('customers/:tenantId/bot-config')
  async updateCustomerBotConfig(
    @Param('tenantId') tenantId: string,
    @Body() body: { 
      geminiPromptTemplate?: string; 
      webhookUrl?: string; 
      geminiApiKey?: string;
      n8nWebhookToken?: string;
    },
    @Headers('painel-adm') secret: string // 🔒 Proteção Admin
  ) {
    this.validateAdmin(secret);

    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        geminiPromptTemplate: body.geminiPromptTemplate,
        webhookUrl: body.webhookUrl,
        geminiApiKey: body.geminiApiKey,
        n8nWebhookToken: body.n8nWebhookToken
      }
    });
  }

  // =======================================================
  // ROTA ADMIN: REGERAR CHAVE DE API DE UM CLIENTE
  // =======================================================
  @Patch('customers/:tenantId/regenerate-api-key')
  async adminRegenerateApiKey(
    @Param('tenantId') tenantId: string,
    @Headers('painel-adm') secret: string
  ) {
    this.validateAdmin(secret);
    
    // Gera uma nova chave segura e aleatória
    const newKey = randomUUID();

    return this.prisma.tenant.update({
      where: { id: tenantId },
      data: { apiKey: newKey }
    });
  }

  // Adicione isso no AdminController (onde as rotas usam a verificação da chave mestra)
  @Get('customers/:tenantId/printer-token')
  generatePrinterTokenForCustomer(@Param('tenantId') tenantId: string) {
    // Reutilizamos a função do PrintersService que criamos anteriormente!
    const token = this.printersService.generateDeviceToken(tenantId);
    return {
      success: true,
      deviceToken: token,
    };
  }
}