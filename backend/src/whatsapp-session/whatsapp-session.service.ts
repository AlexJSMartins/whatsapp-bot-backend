// backend/src/whatsapp-session/whatsapp-session.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class WhatsappSessionService {
  constructor(private prisma: PrismaService) {}

  // --- LISTAR SESSÕES DISPONÍVEIS (Para o Dropdown) ---
  // Retorna apenas conexões que ainda NÃO foram vinculadas a um Bot (Tenant)
  async findAvailable() {
    return this.prisma.whatsappSession.findMany({
      where: {
        status: 'CONNECTED',
        tenant: null,  // Só traz quem não tem dono (tenant)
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

  // --- SALVAR/ATUALIZAR SESSÃO (Usado no Callback do Facebook) ---
  async upsertSession(data: {
    phoneNumberId: string;
    wabaId: string;
    accessToken: string;
    name?: string;
  }) {
    return this.prisma.whatsappSession.upsert({
      where: { phoneNumberId: data.phoneNumberId },
      update: {
        accessToken: data.accessToken,
        status: 'CONNECTED',
        wabaId: data.wabaId,
        name: data.name || undefined
      },
      create: {
        phoneNumberId: data.phoneNumberId,
        wabaId: data.wabaId,
        accessToken: data.accessToken,
        name: data.name || 'WhatsApp Conectado',
        verifyToken: Math.random().toString(36).slice(-10), // Gera token aleatório para webhook
        status: 'CONNECTED'
      }
    });
  }

  // --- LISTAR TODAS (Para Debug ou Admin) ---
  async findAll() {
    return this.prisma.whatsappSession.findMany({
      include: {
        tenant: {
          select: { id: true, name: true }
        }
      }
    });
  }
}