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
    // 5. [NOVO] FUNIL DE RETENÇÃO REAL (Gargalos) - "Onde eles param?"
    // =====================================================================
    // Aqui está o valor real. Agrupamos pelo 'currentStep'.
    // Ex: Passo 1 (100 pessoas) -> Passo 2 (50 pessoas) -> Passo 3 (10 pessoas)
    
    const stepsRaw = await this.prisma.contact.groupBy({
      by: ['currentStep'],
      where: {
        tenantId,
        currentStep: { not: null },
        // Dica: Se quiser filtrar apenas contatos ativos recentemente, descomente abaixo:
        // lastMessageAt: { gte: startDate } 
      },
      _count: { id: true },
      orderBy: { currentStep: 'asc' }, // Ordena do passo 1 para frente
    });

    // Vamos calcular a % de retenção baseada no passo anterior (opcional, mas rico)
    // Mas para o gráfico simples, apenas Label e Count bastam.
    const retentionChart = stepsRaw.map((item, index) => {
      // Se você tiver nomes para os passos no seu JSON de config, poderia buscar aqui.
      // Por enquanto, usaremos "Passo X".
      return {
        label: `Passo ${item.currentStep}`, // Eixo X
        step: item.currentStep,
        count: item._count.id,              // Eixo Y (Altura da barra)
        // Cor dinâmica: Verde para o início, Vermelho para o fim (gargalo)
        color: index === 0 ? '#4CAF50' : '#FF9800', 
      };
    });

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
      volumeChart,     // Gráfico de Linha (Volume Tempo)
      
      funnel: productStats, // Renomeado no Flutter para 'Produtos Populares'
      
      retention: retentionChart, // [NOVO] O Funil de Vendas Real (Passo a Passo)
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