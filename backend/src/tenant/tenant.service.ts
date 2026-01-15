// backend/src/tenant/tenant.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class TenantService {
  constructor(private prisma: PrismaService) {}

  // --- CRIAR NOVO BOT (TENANT) ---
  async create(createTenantDto: CreateTenantDto) {
    const { whatsappSessionId, ...tenantData } = createTenantDto;

    // 1. Verifica se a sessão do WhatsApp existe
    const session = await this.prisma.whatsappSession.findUnique({
      where: { id: whatsappSessionId }
    });

    if (!session) {
      throw new NotFoundException('A sessão do WhatsApp informada não existe.');
    }

    // 2. Verifica se a sessão já está sendo usada por outro Bot
    // (Regra de negócio: 1 Número = 1 Bot)
    const sessionInUse = await this.prisma.tenant.findFirst({
      where: { whatsappSessionId: whatsappSessionId }
    });

    if (sessionInUse) {
      throw new BadRequestException('Este número de WhatsApp já está vinculado a outro Bot.');
    }

    // 3. Cria o Tenant e vincula
    return this.prisma.tenant.create({
      data: {
        ...tenantData,
        whatsappSession: {
          connect: { id: whatsappSessionId }
        }
      },
      include: {
        whatsappSession: true // Retorna já com os dados do whats
      }
    });
  }

  // --- LISTAR TODOS ---
  findAll() {
    return this.prisma.tenant.findMany({
      include: {
        whatsappSession: true // Importante para o Frontend mostrar o número/status
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }

  // --- BUSCAR UM ---
  async findOne(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        whatsappSession: true
      }
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant com ID "${id}" não encontrado`);
    }
    return tenant;
  }

  // --- ATUALIZAR ---
  async update(id: string, updateTenantDto: UpdateTenantDto) {
    const { whatsappSessionId, ...data } = updateTenantDto;

    // Se estiver tentando trocar o número do WhatsApp
    if (whatsappSessionId) {
       const session = await this.prisma.whatsappSession.findUnique({
          where: { id: whatsappSessionId }
       });
       if (!session) throw new NotFoundException('Nova sessão de WhatsApp não encontrada.');
       
       // Verifica duplicidade apenas se o ID for diferente do atual
       const sessionInUse = await this.prisma.tenant.findFirst({
          where: { whatsappSessionId, NOT: { id } }
       });
       if (sessionInUse) throw new BadRequestException('Este número já pertence a outro Bot.');
    }

    return this.prisma.tenant.update({
      where: { id },
      data: {
        ...data,
        // Só atualiza a conexão se o ID for enviado
        ...(whatsappSessionId && {
            whatsappSession: { connect: { id: whatsappSessionId } }
        })
      },
      include: { whatsappSession: true }
    });
  }

  // --- REMOVER ---
  remove(id: string) {
    // Ao deletar o Tenant, a sessão do WhatsApp permanece no banco (desvinculada),
    // disponível para ser usada em outro bot se quiser.
    return this.prisma.tenant.delete({
      where: { id },
    });
  }
}