import { Body, Controller, Get, Headers, NotFoundException, Param, Patch, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service'; // Ajuste o caminho se necessário

@Controller('admin')
export class AdminController {
  constructor(private prisma: PrismaService) {}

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
            status: true,
            planType: true,
            expiresAt: true,
            kiwifyId: true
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
}