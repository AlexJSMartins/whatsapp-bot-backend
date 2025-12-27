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
    // 3. FUNIL DE VENDAS (DINÂMICO) - Volume por Produto Ativo
    // =====================================================================
    
    // Passo A: Conta quantos contatos estão em cada produto (currentProductId)
    const funnelRaw = await this.prisma.contact.groupBy({
      by: ['currentProductId'],
      where: {
        tenantId,
        currentProductId: { not: null }, // Pega só quem está em algum funil
        // Opcional: Se quiser pegar só quem mexeu recentemente
        // lastMessageAt: { gte: startDate, lte: endDate } 
      },
      _count: {
        id: true,
      },
      orderBy: {
        _count: {
          id: 'desc', // Ordena do mais popular para o menos popular
        }
      },
      take: 5 // Pega apenas os top 5 funis para não quebrar o gráfico
    });

    // Passo B: Busca os nomes dos produtos no banco (pois o Raw só tem o ID)
    // Extrai os IDs encontrados no passo anterior
    const productIds = funnelRaw.map(f => f.currentProductId).filter(id => id !== null) as string[];

    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        tenantId,
      },
      select: { id: true, name: true }
    });

    // Passo C: Paleta de cores para o gráfico (cíclica)
    const colors = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444'];

    // Passo D: Monta o objeto final misturando a contagem com o nome
    const funnelStats = funnelRaw.map((item, index) => {
      // Acha o nome do produto correspondente ao ID
      const prod = products.find(p => p.id === item.currentProductId);
      
      return {
        name: prod ? prod.name : 'Funil Desconhecido', // Nome do Produto
        count: item._count.id,                          // Quantidade de pessoas nele
        color: colors[index % colors.length],           // Pega uma cor da lista
      };
    });

    // =====================================================================
    // 4. NOVO: CÁLCULO REAL DO TEMPO DE RESPOSTA
    // =====================================================================
    
    // Buscamos apenas os campos necessários (role e timestamp) para ser leve
    const messages = await this.prisma.message.findMany({
      where: {
        contact: { tenantId },
        timestamp: { gte: startDate, lte: endDate },
      },
      orderBy: [
        { contactId: 'asc' }, // Agrupa por contato
        { timestamp: 'asc' }  // Ordena por tempo
      ],
      select: {
        role: true,
        timestamp: true,
        contactId: true
      }
    });

    let totalTimeMs = 0;
    let interactionsCount = 0;

    // Percorre as mensagens para achar pares: USER -> MODEL
    for (let i = 0; i < messages.length - 1; i++) {
      const currentMsg = messages[i];
      const nextMsg = messages[i + 1];

      // Verifica se são do mesmo contato e se a sequência é Usuario -> Bot
      if (currentMsg.contactId === nextMsg.contactId && 
          currentMsg.role === 'USER' && 
          nextMsg.role === 'MODEL') {
        
        const diff = nextMsg.timestamp.getTime() - currentMsg.timestamp.getTime();

        // Filtro de Sanidade: Se demorou mais de 2 horas, consideramos que o fluxo parou e voltou depois.
        // Não queremos estragar a média com conversas retomadas dias depois.
        if (diff < 2 * 60 * 60 * 1000) { 
          totalTimeMs += diff;
          interactionsCount++;
        }
      }
    }

    const avgTimeMs = interactionsCount > 0 ? totalTimeMs / interactionsCount : 0;
    const avgResponseTime = this.formatDuration(avgTimeMs);

    return {
      stats: {
        totalContacts,
        activeLeads,
        humanAttention,
        avgResponseTime, // Agora envia o valor real!
      },
      volumeChart,
      funnelStats,
    };
  }

  // --- Função Auxiliar para formatar o tempo ---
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