// backend/src/tenant/tenant.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { PrismaService } from 'src/prisma/prisma.service';

import { randomBytes } from 'crypto';

@Injectable()
export class TenantService {
  constructor(private prisma: PrismaService) {}

  // --- CRIAR NOVO BOT (TENANT) ---
  
  async create(createTenantDto: CreateTenantDto) {
    const { whatsappSessionId, ...tenantData } = createTenantDto;

    // 2. GERA A CHAVE DE API AUTOMATICAMENTE (Se não for fornecida)
    const generatedApiKey = tenantData.apiKey || `sf_${randomBytes(24).toString('hex')}`;

    // 3. Verifica se a sessão do WhatsApp existe (apenas se for enviada na criação)
    if (whatsappSessionId) {
       const session = await this.prisma.whatsappSession.findUnique({
         where: { id: whatsappSessionId }
       });

       if (!session) {
         throw new NotFoundException('A sessão do WhatsApp informada não existe.');
       }

       const sessionInUse = await this.prisma.tenant.findFirst({
         where: { whatsappSessionId: whatsappSessionId }
       });

       if (sessionInUse) {
         throw new BadRequestException('Este número de WhatsApp já está vinculado a outro Bot.');
       }
    }

    // 4. Cria o Tenant salvando a nova apiKey
    return this.prisma.tenant.create({
      data: {
        ...tenantData,
        apiKey: generatedApiKey, // ⬅️ Salva a chave no banco
        ...(whatsappSessionId && {
            whatsappSession: {
              connect: { id: whatsappSessionId }
            }
        })
      },
      include: {
        whatsappSession: true 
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

    // Preparamos o objeto de relacionamento do Prisma
    let whatsappSessionUpdate: any = undefined;

    // CENÁRIO 1: O usuário quer VINCULAR um novo número
    if (whatsappSessionId !== undefined && whatsappSessionId !== null) {
      const session = await this.prisma.whatsappSession.findUnique({
         where: { id: whatsappSessionId }
      });
      if (!session) throw new NotFoundException('Nova sessão de WhatsApp não encontrada.');
      
      const sessionInUse = await this.prisma.tenant.findFirst({
         where: { whatsappSessionId, NOT: { id } }
      });
      if (sessionInUse) throw new BadRequestException('Este número já pertence a outro Bot.');

      // Diz ao Prisma para conectar este ID
      whatsappSessionUpdate = { connect: { id: whatsappSessionId } };
    } 
    // CENÁRIO 2: O usuário quer DESVINCULAR o número atual (enviou null do Front)
    else if (whatsappSessionId === null) {
      // Diz ao Prisma para remover qualquer conexão existente
      whatsappSessionUpdate = { disconnect: true };
    }

    return this.prisma.tenant.update({
      where: { id },
      data: {
        ...data,
        // Aplica a regra de conexão/desconexão apenas se o usuário tiver alterado o campo
        ...(whatsappSessionUpdate !== undefined && {
          whatsappSession: whatsappSessionUpdate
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