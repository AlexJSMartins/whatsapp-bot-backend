import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class WhatsappSessionService {
  constructor(private prisma: PrismaService) {}

  // --- LISTAR SESSÕES DISPONÍVEIS ---
  async findAvailable(userId: string) {
    return this.prisma.whatsappSession.findMany({
      where: {
        status: 'CONNECTED',
        tenant: null,
        userId: userId // 🔒 A TRAVA DE SEGURANÇA É AQUI!
      },
      select: {
        id: true,
        phoneNumberId: true,
        name: true,
        wabaId: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }

  // --- SALVAR/ATUALIZAR SESSÃO ---
  async upsertSession(data: {
    phoneNumberId: string;
    wabaId: string;
    accessToken: string;
    name?: string;
    userId: string; // ⬅️ ADICIONAR ISSO AQUI
  }) {
    return this.prisma.whatsappSession.upsert({
      where: { phoneNumberId: data.phoneNumberId },
      update: {
        accessToken: data.accessToken,
        status: 'CONNECTED',
        wabaId: data.wabaId,
        name: data.name || undefined,
        userId: data.userId // E AQUI
      },
      create: {
        phoneNumberId: data.phoneNumberId,
        wabaId: data.wabaId,
        accessToken: data.accessToken,
        name: data.name || 'WhatsApp Conectado',
        verifyToken: Math.random().toString(36).slice(-10),
        status: 'CONNECTED',
        userId: data.userId // E AQUI
      }
    });
  }

  // --- LISTAR TODAS ---
  async findAll(userId: string) {
    return this.prisma.whatsappSession.findMany({
      where: { userId: userId }, // 🔒 Protege a listagem geral também
      include: {
        tenant: {
          select: { id: true, name: true }
        }
      }
    });
  }

  // 1. MÉTODO PARA RENOMEAR A SESSÃO
  async updateName(id: string, userId: string, name: string) {
    const session = await this.prisma.whatsappSession.findFirst({ 
      where: { id, userId } 
    });
    
    if (!session) throw new NotFoundException('Sessão não encontrada');
    
    return this.prisma.whatsappSession.update({
      where: { id },
      data: { name }
    });
  }

  // 2. MÉTODO PARA DELETAR A SESSÃO
  async deleteSession(id: string, userId: string) {
    const session = await this.prisma.whatsappSession.findFirst({
      where: { id, userId },
      include: { tenant: true } // Busca para ver se tem bot conectado
    });
    
    if (!session) throw new NotFoundException('Sessão não encontrada');
    
    if (session.tenant) {
      throw new BadRequestException(`Este número está em uso pelo bot "${session.tenant.name}". Exclua ou desvincule o Bot primeiro.`);
    }
    
    return this.prisma.whatsappSession.delete({
      where: { id }
    });
  }
}
