import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { startOfDay, endOfDay, subDays } from 'date-fns';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getSummary(tenantId: string, days: number = 7) {
    const startDate = startOfDay(subDays(new Date(), days));
    const endDate = endOfDay(new Date());

    // 1. Totais Gerais
    const totalContacts = await this.prisma.contact.count({
      where: { tenantId },
    });

    const humanAttention = await this.prisma.contact.count({
      where: { 
        tenantId,
        botStatus: 'PAUSED', 
      },
    });

    const activeLeads = await this.prisma.contact.count({
      where: {
        tenantId,
        lastMessageAt: { gte: startDate, lte: endDate },
      },
    });

    // 2. Gráfico de Volume
    const volumeRaw = await this.prisma.message.groupBy({
      by: ['timestamp'],
      where: {
        contact: { tenantId }, 
        timestamp: { gte: startDate, lte: endDate },
      },
      _count: { id: true },
    });

    const volumeMap = new Map<string, number>();
    volumeRaw.forEach((item) => {
      const dateObj = new Date(item.timestamp);
      const day = `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}`;
      volumeMap.set(day, (volumeMap.get(day) || 0) + item._count.id);
    });

    const volumeChart = Array.from(volumeMap.entries()).map(([name, msg]) => ({
      name,
      msg,
    }));

    
    
    // =====================================================================
    // 3. DISTRIBUIÇÃO POR PRODUTO (Pie Chart) - "Qual produto é mais popular?"
    // =====================================================================
    // Mantive essa lógica pois ela é útil para saber QUAL produto atrai mais,
    // mas renomeamos para 'productStats' para não confundir com o funil de etapas.
    
    const productsRaw = await this.prisma.contact.groupBy({
      by: ['currentProductId'],
      where: {
        tenantId,
        currentProductId: { not: null },
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 5 
    });

    const productIds = productsRaw.map(f => f.currentProductId).filter(id => id !== null) as string[];

    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, tenantId },
      select: { id: true, name: true }
    });

    const colors = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444'];

    const productStats = productsRaw.map((item, index) => {
      const prod = products.find(p => p.id === item.currentProductId);
      return {
        name: prod ? prod.name : 'Outros',
        count: item._count.id,
        color: colors[index % colors.length],
      };
    });
    // =====================================================================
    // 4. CÁLCULO REAL DO TEMPO DE RESPOSTA
    // =====================================================================
    
    const messages = await this.prisma.message.findMany({
      where: {
        contact: { tenantId },
        timestamp: { gte: startDate, lte: endDate },
      },
      orderBy: [
        { contactId: 'asc' },
        { timestamp: 'asc' } 
      ],
      select: {
        role: true,
        timestamp: true,
        contactId: true
      }
    });

    let totalTimeMs = 0;
    let interactionsCount = 0;

    for (let i = 0; i < messages.length - 1; i++) {
      const currentMsg = messages[i];
      const nextMsg = messages[i + 1];

      if (currentMsg.contactId === nextMsg.contactId && 
          currentMsg.role === 'USER' && 
          nextMsg.role === 'MODEL') {
        
        const diff = nextMsg.timestamp.getTime() - currentMsg.timestamp.getTime();

        if (diff < 2 * 60 * 60 * 1000) { 
          totalTimeMs += diff;
          interactionsCount++;
        }
      }
    }

    const avgTimeMs = interactionsCount > 0 ? totalTimeMs / interactionsCount : 0;
    const avgResponseTime = this.formatDuration(avgTimeMs);

   // =====================================================================
    // 5. [ATUALIZADO] ANÁLISE DE RETENÇÃO + ATENDIMENTO HUMANO
    // =====================================================================
    
    // A. Busca contatos que estão com o BOT (Status ACTIVE) agrupados por passo
    const botStepsRaw = await this.prisma.contact.groupBy({
      by: ['currentStep'],
      where: {
        tenantId,
        botStatus: 'ACTIVE', // Apenas robô ativo
        // currentStep: { not: null }, // Se quiser ignorar nulos
      },
      _count: { id: true },
      orderBy: { currentStep: 'asc' },
    });

    // B. Busca contatos que estão com HUMANO (Status PAUSED)
    // Vamos considerar "Humano" como uma "etapa especial" no gráfico
    const humanCount = await this.prisma.contact.count({
      where: {
        tenantId,
        botStatus: 'PAUSED',
      }
    });

    // C. Mapeia os passos do Bot
    const retentionChart = botStepsRaw.map(item => {
      const step = item.currentStep || 1; // Se nulo, assume passo 1
      return {
        step: step, 
        label: `Passo ${step}`,
        count: item._count.id,
        isHuman: false, // Flag para o front saber pintar de outra cor
      };
    });

    // D. Consolida duplicatas (caso passo null vire 1 e já exista 1)
    const consolidatedMap = new Map<string, any>();
    
    retentionChart.forEach(item => {
      const key = item.step.toString();
      if (consolidatedMap.has(key)) {
        consolidatedMap.get(key).count += item.count;
      } else {
        consolidatedMap.set(key, item);
      }
    });

    // Converte de volta para lista
    const finalChart = Array.from(consolidatedMap.values());

    // E. Adiciona a barra de "Humano" no final (ou início, como preferir)
    if (humanCount > 0) {
      finalChart.push({
        step: 999, // Um número alto para ficar no final do gráfico
        label: 'Humano',
        count: humanCount,
        isHuman: true, // Flag importante
      });
    }

    // Ordena para garantir (Passos 1, 2, 3 ... Humano)
    finalChart.sort((a, b) => a.step - b.step);

    // =====================================================================
    // RETORNO ATUALIZADO
    // =====================================================================
    return {
      stats: {
        totalContacts,
        activeLeads,
        humanAttention,
        avgResponseTime,
      },
      volumeChart,
      
      // CORREÇÃO AQUI:
      // Você chamou de 'productStats' lá em cima no Item 3.
      // Então aqui deve ser 'productStats' também.
      funnel: productStats, 
      
      retentionChart: finalChart, 
    };
  }

  // --- Função Auxiliar ---
  private formatDuration(ms: number): string {
    if (ms === 0) return '0s';
    
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor((ms / (1000 * 60 * 60)));

    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  }
}