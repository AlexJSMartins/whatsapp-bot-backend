// backend/src/utils/cleanup/cleanup.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class CleanupService {
  private readonly logger = new Logger(CleanupService.name);

  constructor(private prisma: PrismaService) {}

  // Roda automaticamente todos os dias à meia-noite
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async cleanOldData() {
    this.logger.log('🧹 Iniciando rotina de limpeza do banco de dados...');
    
    try {
      // 1. Limpeza de Mensagens Antigas (Mais de 30 dias)
      const dataLimiteMensagens = new Date();
      dataLimiteMensagens.setDate(dataLimiteMensagens.getDate() - 30);

      const deletadas = await this.prisma.message.deleteMany({
        where: {
          timestamp: {
            lt: dataLimiteMensagens,
          },
        },
      });
      
      this.logger.log(`✅ Limpeza concluída: ${deletadas.count} mensagens antigas removidas.`);

      // 2. Limpeza de Webhooks Processados (Idempotência - Mais de 7 dias)
      const dataLimiteIdempotencia = new Date();
      dataLimiteIdempotencia.setDate(dataLimiteIdempotencia.getDate() - 7);

      const webhooksLimpados = await this.prisma.processedMessage.deleteMany({
        where: {
          processedAt: {
            lt: dataLimiteIdempotencia,
          },
        },
      });

      this.logger.log(`✅ Cache de Webhooks limpo: ${webhooksLimpados.count} registros antigos removidos.`);

    } catch (error: any) {
      this.logger.error('❌ Erro ao executar a rotina de limpeza:', error.message);
    }
  }
}