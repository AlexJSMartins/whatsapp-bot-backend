// backend/src/webhook/ai.processor.ts
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { GeminiService } from 'src/utils/gemini/gemini.service';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { EventsGateway } from 'src/events/events.gateway';
import { Content } from '@google/generative-ai';
import axios from 'axios';

@Processor('ai-queue')
@Injectable()
export class AiProcessor extends WorkerHost {
  private readonly logger = new Logger(AiProcessor.name);

  constructor(
    private prisma: PrismaService,
    private geminiService: GeminiService,
    private whatsappService: WhatsappService,
    private eventsGateway: EventsGateway,
  ) {
    super();
  }

  async process(job: Job<any>): Promise<any> {
    const { tenantConfig, conversationState, userMessage, wamidToMarkRead, productData } = job.data;
    const conversationId = conversationState.id;

    this.logger.log(`[Job ${job.id}] 🤖 Processando IA para o contato: ${conversationState.waId}`);

    try {
      // =================================================================
      // FILTRO DE MEMÓRIA (CONTEXTO DA IA) - 24 HORAS
      // =================================================================
      const HORAS_MEMORIA = 24; // Quantas horas de histórico a IA deve considerar para contexto
      const limiteMemoria = new Date();
      limiteMemoria.setHours(limiteMemoria.getHours() - HORAS_MEMORIA);

      // 1. Busca Histórico Recente do Banco para contexto
      const recentMessages = await this.prisma.message.findMany({
        where: {
          contactId: conversationId,
          type: { not: 'system_intent' },
          timestamp: { gte: limiteMemoria }
        },
        orderBy: { timestamp: 'asc' },
        take: 20,
      });

      const historyForGemini: Content[] = [];
      let lastRole = '';

      // 1: Mescla mensagens consecutivas. Se o lead mandou 3 frases separadas, junta tudo num balão só.
      for (const msg of recentMessages) {
        const role = msg.role === 'USER' ? 'user' : 'model';
        if (role === lastRole && historyForGemini.length > 0) {
          historyForGemini[historyForGemini.length - 1].parts[0].text += `\n${msg.body}`;
        } else {
          historyForGemini.push({ role, parts: [{ text: msg.body }] });
          lastRole = role;
        }
      }

      // Como a mensagem atual já foi salva no banco, ela está duplicada (no histórico e na variável).
      // Remove o último balão do usuário do histórico e o usamos como a "Mensagem Atual".
      let textoAtualConsolidado = userMessage.text;
      if (historyForGemini.length > 0 && historyForGemini[historyForGemini.length - 1].role === 'user') {
        const ultimoBlocoUser = historyForGemini.pop();
        textoAtualConsolidado = ultimoBlocoUser!.parts[0].text;
      }
      userMessage.text = textoAtualConsolidado;

      // 2. Monta o Prompt com os dados do Tenant (E FUSO HORÁRIO BRASILEIRO)
      const hoje = new Date();
      const timezoneBR = { timeZone: 'America/Sao_Paulo' }; // Trava no horário de Brasília
      const dataFormatada = hoje.toLocaleDateString('pt-BR', timezoneBR);
      const diaDaSemana = hoje.toLocaleDateString('pt-BR', { weekday: 'long', ...timezoneBR });

      const contextoTemporal = `\n\n--- INFORMAÇÃO DE SISTEMA ---\nHOJE É: ${diaDaSemana}, dia ${dataFormatada}.\nUse esta data base para calcular qualquer termo como "hoje", "amanhã" ou "próxima semana".`;

      let finalSystemPrompt = tenantConfig.geminiPromptTemplate
        ?.replace(/\${botName}/g, tenantConfig.botName || 'Assistente')
        ?.replace(/\${companyName}/g, tenantConfig.companyName || 'Empresa')
        ?.replace(/\${productData}/g, productData || '') || 'Seja um assistente útil e direto.';

      // Concatena a data no final do prompt
      finalSystemPrompt += contextoTemporal;

      // 3. Chama o Gemini
      const botResponseText = await this.geminiService.getGeminiResponse(
        finalSystemPrompt,
        historyForGemini,
        userMessage,
        tenantConfig.geminiApiKey,
      );

      if (botResponseText) {
        // 4. Marca como lida na Meta
        await this.whatsappService.markMessageAsRead(
          wamidToMarkRead,
          tenantConfig.metaAccessToken,
          tenantConfig.phoneNumberId
        );

        // =====================================================================
        // ORQUESTRAÇÃO HÍBRIDA (GATILHO DE AÇÃO VS RESPOSTA NORMAL)
        // =====================================================================
        if (botResponseText.includes('[ACAO:')) {
          this.logger.log(`[Job ${job.id}] ⚡ Intenção detectada pelo Gemini. Redirecionando para o n8n...`);

          // 5a. Não envia pro WhatsApp. Apenas salva no banco como um "Comando de Sistema" para manter o histórico oculto do usuário.
          const savedMsg = await this.prisma.message.create({
            data: {
              contactId: conversationId,
              role: 'MODEL',
              body: botResponseText,
              type: 'system_intent',
              status: 'processed',
            }
          });

          // 5b. Tenta disparar o Webhook do Tenant
          if (tenantConfig.webhookUrl) {
            try {
              await axios.post(tenantConfig.webhookUrl, {
                event: 'ai_action_intent',
                tenant: { id: tenantConfig.id, name: tenantConfig.name },
                contact: { id: conversationState.id, waId: conversationState.waId, name: conversationState.name },
                action_payload: botResponseText,
                timestamp: new Date().toISOString()
              }, { timeout: 3000, // Desiste em 3 segundos se o n8n estiver fora

                headers: {
                  'x-n8n-token': tenantConfig.n8nWebhookToken // Cabeçalho de autenticação do n8n
                }
               });
              this.logger.log(`[Job ${job.id}] ✅ Webhook de Ação disparado para o n8n com sucesso.`);
            } catch (webhookErr: any) {
              this.logger.warn(`[Job ${job.id}] ⚠️ Falha ao disparar webhook de Ação: ${webhookErr.message}`);
            }
          } else {
            this.logger.warn(`[Job ${job.id}] ⚠️ Gemini gerou uma Ação, mas o Tenant não tem webhookUrl configurado!`);
            await this.whatsappService.sendTextMessage(
              conversationState.waId,
              "Um momento, vou transferir você para um de nossos especialistas.",
              tenantConfig.metaAccessToken,
              tenantConfig.phoneNumberId,
            );
          }

          // Atualiza status e notifica o painel admin 
          await this.prisma.message.updateMany({
            where: { contactId: conversationId, role: 'USER', status: { not: 'respondido' } },
            data: { status: 'respondido' }
          });

          // Ordem correta (Tenant primeiro, depois Conversation)
          this.eventsGateway.emitNewMessage(tenantConfig.id, conversationId, savedMsg);

        } else {
          // 5c. FLUXO NORMAL (Sem Ação) - O Gemini apenas conversou
          this.logger.log(`[Job ${job.id}] 💬 Conversa normal. Enviando para o WhatsApp...`);

          await this.whatsappService.sendTextMessage(
            conversationState.waId,
            botResponseText,
            tenantConfig.metaAccessToken,
            tenantConfig.phoneNumberId,
          );

          const savedMsg = await this.prisma.message.create({
            data: {
              contactId: conversationId,
              role: 'MODEL',
              body: botResponseText,
              type: 'text',
              status: 'sent',
            }
          });

          await this.prisma.message.updateMany({
            where: { contactId: conversationId, role: 'USER', status: { not: 'respondido' } },
            data: { status: 'respondido' }
          });

          // Ordem correta (Tenant primeiro, depois Conversation)
          this.eventsGateway.emitNewMessage(tenantConfig.id, conversationId, savedMsg);

          this.eventsGateway.emitContactUpdate({
            id: conversationId,
            tenantId: tenantConfig.id,
            lastMessageAt: new Date(),
          });
          this.logger.log(`[Job ${job.id}] ✅ Resposta da IA enviada com sucesso.`);
        }
        // =====================================================================
      }

      return { success: true };
    } catch (error: any) {
      this.logger.error(`[Job ${job.id}] ❌ Erro ao processar resposta da IA:`, error.message);
      throw error;
    }
  }
  // ====================================================================
  //  EVENTO DE FALHA DEFINITIVA (QUANDO O JOB ATINGE O LIMITE DE TENTATIVAS)
  // ====================================================================

  @OnWorkerEvent('failed')
  async onFailed(job: Job, error: Error) {
    // 1. Só dispara o aviso de emergência se o BullMQ esgotar TODAS as tentativas
    if (job.attemptsMade < job.opts.attempts!) {
      this.logger.warn(`Job ${job.id} falhou na tentativa ${job.attemptsMade}. O sistema vai tentar novamente em instantes...`);
      return; // Sai da função e não manda mensagem
    }

    this.logger.error(`Job ${job.id} falhou DEFINITIVAMENTE após ${job.attemptsMade} tentativas: ${error.message}`);

    const { tenantConfig, conversationState } = job.data;
    const contactId = conversationState.id;

    // 2. Envia a mensagem humanizada APENAS UMA VEZ
    try {
      await this.whatsappService.sendTextMessage(
        conversationState.waId,
        "Nosso assistente virtual está passando por uma instabilidade momentânea. 🤖\n\nVou transferir você para um dos nossos especialistas dar continuidade ao seu atendimento, um momento!",
        tenantConfig.metaAccessToken,
        tenantConfig.phoneNumberId
      );
    } catch (whatsErr: any) {
      this.logger.error('Erro ao enviar mensagem de fallback:', whatsErr.message);
    }

    // 3. Muda o status do contato no banco de dados para pausado
    await this.prisma.contact.update({
      where: { id: contactId },
      data: { botStatus: 'PAUSED' }
    });
  }
}
