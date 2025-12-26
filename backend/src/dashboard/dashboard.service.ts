import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service'; 
import { startOfDay, endOfDay, subDays } from 'date-fns';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getSummary(tenantId: string, days: number = 7) {
    const startDate = startOfDay(subDays(new Date(), days));
    const endDate = endOfDay(new Date());

    // 1. Totais Gerais (Cards)
    const totalContacts = await this.prisma.contact.count({
      where: { tenantId },
    });

    const humanAttention = await this.prisma.contact.count({
      where: { 
        tenantId,
        botStatus: 'PAUSED', 
      },
    });

    // Leads Ativos (que mandaram mensagem no período)
    const activeLeads = await this.prisma.contact.count({
      where: {
        tenantId,
        lastMessageAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    // 2. Gráfico de Volume (Mensagens por dia)
    const volumeRaw = await this.prisma.message.groupBy({
      by: ['timestamp'],
      where: {
        contact: { tenantId }, 
        timestamp: {
          gte: startDate,
          lte: endDate,
        },
      },
      _count: {
        id: true,
      },
    });

    // Processar o Raw do Prisma para agrupar por dia (DD/MM)
    const volumeMap = new Map<string, number>();
    
    volumeRaw.forEach((item) => {
      const dateObj = new Date(item.timestamp);
      // Formata como DD/MM
      const day = `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}`;
      volumeMap.set(day, (volumeMap.get(day) || 0) + item._count.id);
    });

    // Converte Map para Array ordenado e garante que dias sem msg apareçam (opcional, aqui simplificado)
    const volumeChart = Array.from(volumeMap.entries()).map(([name, msg]) => ({
      name,
      msg,
    })); // .sort se precisar garantir a ordem cronológica, mas o groupBy geralmente respeita

    // 3. Funil de Vendas (Baseado no currentProduct)
    const funnelRaw = await this.prisma.contact.groupBy({
      by: ['currentProductId'],
      where: {
        tenantId,
        currentProductId: { not: null },
      },
      _count: {
        id: true,
      },
    });

    const products = await this.prisma.product.findMany({
      where: { tenantId },
      select: { id: true, name: true },
    });

    const funnelStats = funnelRaw.map((item) => {
      const prod = products.find((p) => p.id === item.currentProductId);
      return {
        name: prod ? prod.name : 'Desconhecido',
        count: item._count.id,
        color: '#3B82F6', 
      };
    });

    return {
      stats: {
        totalContacts,
        activeLeads,
        humanAttention,
        avgResponseTime: 'Calculando...', 
      },
      volumeChart,
      funnelStats,
    };
  }
}