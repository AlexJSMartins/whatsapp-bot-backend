import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class CampaignService {
  private readonly logger = new Logger(CampaignService.name);
  private readonly META_API_VERSION = 'v19.0';

  constructor(
    private prisma: PrismaService,
    private httpService: HttpService,
  ) {}

  // --- ENTRY POINT ---
  async sendBulkMessage(tenantId: string, listName: string, templateId?: string, messageBody?: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { whatsappSession: true },
    });

    if (!tenant?.whatsappSession) {
      throw new NotFoundException('WhatsApp não conectado.');
    }

    const { phoneNumberId, accessToken } = tenant.whatsappSession;

    const contacts = await this.prisma.contact.findMany({
      where: { tenantId, tags: { has: listName } },
    });

    if (contacts.length === 0) {
      throw new NotFoundException('Nenhum contato encontrado nesta lista.');
    }

    let templateData: any = null;
    if (templateId) {
      templateData = await this.prisma.messageTemplate.findUnique({
        where: { id: templateId },
      });
    }

    // Dispara em background
    this.processCampaign(contacts, phoneNumberId, accessToken, templateData, messageBody || '', tenantId);

    return { message: `Disparo iniciado para ${contacts.length} contatos.`, count: contacts.length };
  }

  // --- FILA DE ENVIO ---
  private async processCampaign(contacts: any[], phoneId: string, token: string, template: any, textBody: string, tenantId: string) {
    this.logger.log(`Iniciando campanha dinâmica para ${contacts.length} contatos...`);

    for (const contact of contacts) {
      // Aqui acontece a mágica da montagem dinâmica
      const payload = this.buildPayload(contact.waId, template, textBody, contact.name);

      try {
        const url = `https://graph.facebook.com/${this.META_API_VERSION}/${phoneId}/messages`;
        
        const { data } = await firstValueFrom(
          this.httpService.post(url, payload, {
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          })
        );

        // Salva histórico
        await this.prisma.message.create({
          data: {
            body: template ? template.name : textBody,
            role: 'MODEL',
            status: 'sent',
            wamid: data.messages[0].id,
            isTemplate: !!template,
            templateName: template?.name,
            contactId: contact.id,
            type: template ? 'template' : 'text',
          },
        });

        // Delay para evitar Rate Limit (200ms)
        await new Promise(resolve => setTimeout(resolve, 200));

      } catch (error: any) {
        const metaError = error.response?.data?.error;
        this.logger.error(`❌ Falha ao enviar para ${contact.waId}`);
        if (metaError) {
            console.error('🔍 Detalhe Erro Meta:', JSON.stringify(metaError, null, 2));
            console.error('📦 Payload que falhou:', JSON.stringify(payload, null, 2));
        }
      }
    }
    this.logger.log('Campanha finalizada.');
  }

  // --- EXTRAÇÃO INTELIGENTE (REGEX) ---
  // Tenta descobrir o que o usuário digitou no lugar de {{n}}
  private extractVariableValue(templateRawText: string, userFullText: string, varIndex: number): string {
    if (!userFullText || !templateRawText) return '';

    // 1. Divide o template onde está a variável. Ex: "Oi {{1}}, tudo bem?" -> ["Oi ", ", tudo bem?"]
    const parts = templateRawText.split(`{{${varIndex}}}`);
    
    // Se o template nem tem essa variável, retorna vazio
    if (parts.length < 2) return '';

    // 2. Escapa caracteres especiais para não quebrar o Regex (ex: ?, *, +)
    const escapeReg = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // 3. Cria padrões curinga para ignorar outras variáveis que estejam antes ou depois
    // Substitui qualquer coisa que pareça {{número}} por .*? (qualquer texto)
    const variablePattern = /\\\{\\\{\d+\\\}\\\}/g; // Regex para pegar {{n}} escapado
    const prefix = escapeReg(parts[0]).replace(variablePattern, '.*?');
    const suffix = escapeReg(parts[1]).replace(variablePattern, '.*?');

    // 4. Monta a Regex Final: prefixo + (CONTEUDO) + sufixo
    // O 's' flag (dotAll) não é suportado em todos ambientes Node antigos, então usamos [\s\S] para pegar quebras de linha
    const regex = new RegExp(`${prefix}([\\s\\S]*?)${suffix}`);
    
    const match = userFullText.match(regex);

    if (match && match[1]) {
        let value = match[1].trim();
        // Limpeza de segurança: Meta proíbe quebras de linha em parâmetros de Body
        return value.replace(/\n/g, ' ').trim();
    }

    return '';
  }

  // --- CONSTRUTOR DE PAYLOAD (DINÂMICO) ---
  private buildPayload(to: string, template: any, textBody: string, contactName: string) {
    // 1. Texto Livre
    if (!template) {
      return {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: to,
        type: 'text',
        text: { body: textBody.replace('{{1}}', contactName || 'Cliente') }
      };
    }

    const components: any[] = [];
    
    // Extrai o texto cru do template (body)
    let templateRawText = "";
    if (template.components) {
        const comps = typeof template.components === 'string' ? JSON.parse(template.components) : template.components;
        const bodyComp = comps.find((c: any) => c.type === 'BODY');
        if (bodyComp) templateRawText = bodyComp.text || "";
    }

    // 2. Lógica Dinâmica de Variáveis
    const parameters: any[] = [];
    
    // Encontra todas as variáveis {{1}}, {{2}}, etc. no texto original
    const matches = templateRawText.match(/{{\d+}}/g);
    
    if (matches) {
        // Descobre qual é o maior número (ex: se tiver {{1}} e {{3}}, o max é 3)
        // Extrai apenas os números, converte para Int e pega o maior
        const maxVar = Math.max(...matches.map(m => parseInt(m.replace(/\D/g, ''), 10)));

        // Loop de 1 até o máximo encontrado
        for (let i = 1; i <= maxVar; i++) {
            let value = '';

            if (i === 1) {
                // {{1}} é reservado para o Nome do Cliente por convenção
                value = contactName || 'Cliente';
            } else {
                // Tenta extrair do texto digitado pelo usuário
                const extracted = this.extractVariableValue(templateRawText, textBody, i);
                
                // Se extraiu algo válido e diferente do placeholder original
                if (extracted && extracted !== `{{${i}}}`) {
                    value = extracted;
                } else {
                    // Fallback se não conseguiu extrair (evita erro 400 da Meta)
                    value = ' '; // Espaço em branco ou texto genérico
                }
            }

            parameters.push({ type: 'text', text: value });
        }
    }

    // Adiciona ao payload apenas se tiver parâmetros
    if (parameters.length > 0) {
        components.push({
            type: 'body',
            parameters: parameters
        });
    }

    return {
      messaging_product: 'whatsapp',
      to: to,
      type: 'template',
      template: {
        name: template.name,
        language: { code: template.language || 'pt_BR' },
        components
      }
    };
  }
}