import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { StorageService } from 'src/utils/storage/storage.service';

@Injectable()
export class CampaignService {
  private readonly logger = new Logger(CampaignService.name);
  private readonly metaApiVersion: string;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private whatsappService: WhatsappService,
    private storageService: StorageService,
  ) {
    this.metaApiVersion = this.configService.get<string>('META_API_VERSION') || 'v19.0';
  }

  // --- ENTRY POINT ---
  async sendBulkMessage(
    tenantId: string, 
    listName: string, 
    templateId?: string, 
    messageBody?: string,
    file?: Express.Multer.File,
    variablesString?: string, 
    customButtonsString?: string,
    // ADICIONEI ESTE PARÂMETRO NO CONTROLLER, ELE PRECISA CHEGAR AQUI
    mediaTypeInput?: string 
  ) {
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

    const variables = variablesString ? JSON.parse(variablesString) : { body: {}, buttons: {} };
    const customButtons = customButtonsString ? JSON.parse(customButtonsString) : [];

    // --- LÓGICA DE MÍDIA ÚNICA ---
    let mediaId: string | null = null;
    let publicUrl: string | null = null;
    // Detecta o tipo se não vier do front (fallback)
    let finalMediaType = mediaTypeInput; 

    if (file) {
      this.logger.log(`[MASSA] Processando mídia (${file.mimetype}) para ${contacts.length} contatos...`);
      
      // Auto-detecção simples caso o front não mande
      if (!finalMediaType) {
        if (file.mimetype.includes('image')) finalMediaType = 'IMAGE';
        else if (file.mimetype.includes('video')) finalMediaType = 'VIDEO';
        else finalMediaType = 'DOCUMENT';
      }

      publicUrl = await this.storageService.uploadFileToHostGator(file);
      mediaId = await this.whatsappService.uploadMediaToMeta(file, phoneNumberId, accessToken);
    }

    // Dispara
    this.processCampaign(
      contacts, 
      phoneNumberId, 
      accessToken, 
      templateData, 
      messageBody || '', 
      mediaId, 
      finalMediaType, // Passa o tipo correto
      publicUrl,
      variables,
      customButtons
    );

    return { 
      message: `Disparo iniciado para ${contacts.length} contatos.`, 
      count: contacts.length 
    };
  }

  // --- FILA DE ENVIO ---
  private async processCampaign(
    contacts: any[], 
    phoneId: string, 
    token: string, 
    template: any, 
    textBody: string, 
    mediaId: string | null, 
    mediaType: string | undefined, // Novo
    publicUrl: string | null,
    variables: any,
    customButtons: any[]
  ) {
    this.logger.log(`Iniciando envio. Tipo Mídia: ${mediaType || 'Nenhum'}`);

    for (const contact of contacts) {
      const payload = this.buildPayload(
        contact.waId, 
        template, 
        textBody, 
        contact.name, 
        mediaId, 
        mediaType, // Passa o tipo
        variables, 
        customButtons
      );

      try {
        await this.whatsappService['sendMessagePayload'](payload, token, phoneId);

        await this.prisma.message.create({
          data: {
            body: template ? `[Template: ${template.name}]` : textBody,
            role: 'MODEL',
            status: 'sent',
            mediaUrl: publicUrl,
            isTemplate: !!template,
            templateName: template?.name,
            contactId: contact.id,
            // Salva o tipo correto no banco
            type: template ? 'template' : (customButtons.length > 0 ? 'interactive' : (mediaType ? mediaType.toLowerCase() : 'text')),
          },
        });

        await new Promise(resolve => setTimeout(resolve, 200)); 
      } catch (error: any) {
        this.logger.error(`❌ Falha ao enviar para ${contact.waId}: ${JSON.stringify(error.response?.data || error.message)}`);
      }
    }
    this.logger.log('Campanha finalizada.');
  }

  // --- CONSTRUTOR DE PAYLOAD (CORRIGIDO PARA VÍDEO/DOC) ---
  private buildPayload(
    to: string, 
    template: any, 
    textBody: string, 
    contactName: string, 
    mediaId: string | null,
    mediaType: string | undefined,
    variables: any, 
    customButtons: any[] 
  ) {
    // ============================================================
    // CENÁRIO 1: MENSAGEM DE TEXTO LIVRE
    // ============================================================
    if (!template) {
      
      // A. MENSAGEM INTERATIVA (Botões + Texto + Opcional Header Mídia)
      if (customButtons && customButtons.length > 0) {
        const interactive: any = {
          type: "button",
          body: { text: textBody.replace('{{1}}', contactName || 'Cliente') },
          action: {
            buttons: customButtons.map((btn, idx) => ({
              type: "reply",
              reply: {
                id: `btn_${idx}`,
                title: btn.text
              }
            }))
          }
        };

        // Header de Mídia na Interativa (Suporta IMAGE, VIDEO, DOCUMENT)
        if (mediaId && mediaType) {
          const typeLower = mediaType.toLowerCase(); // image, video, document
          interactive.header = {
            type: typeLower,
            [typeLower]: { id: mediaId }
             // Se for documento, pode adicionar filename aqui se quiser
          };
        }

        return {
          messaging_product: 'whatsapp',
          to,
          type: 'interactive',
          interactive
        };
      }

      // B. MENSAGEM DE MÍDIA SIMPLES (Sem botões)
      if (mediaId && mediaType) {
        const typeLower = mediaType.toLowerCase();
        return {
          messaging_product: 'whatsapp',
          to,
          type: typeLower, // Agora dinâmico: 'image', 'video' ou 'document'
          [typeLower]: { 
            id: mediaId, 
            caption: textBody ? textBody.replace('{{1}}', contactName || 'Cliente') : undefined 
          }
        };
      }

      // C. APENAS TEXTO
      return {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: textBody.replace('{{1}}', contactName || 'Cliente') }
      };
    }

    // ============================================================
    // CENÁRIO 2: TEMPLATE (Mantém a lógica que já funcionava)
    // ============================================================
    
    const components: any[] = [];
    const templateStruct = typeof template.components === 'string' ? JSON.parse(template.components) : template.components;

    // Header do Template
    const headerDef = templateStruct.find((c: any) => c.type === 'HEADER');
    if (headerDef && mediaId && ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(headerDef.format)) {
      components.push({
        type: 'header',
        parameters: [{
          type: headerDef.format.toLowerCase(),
          [headerDef.format.toLowerCase()]: { id: mediaId }
        }]
      });
    }

    // Body do Template
    const bodyDef = templateStruct.find((c: any) => c.type === 'BODY');
    if (bodyDef) {
        const paramList: any[] = [];
        const matches = (bodyDef.text || "").match(/{{\d+}}/g);
        
        if (matches) {
            matches.forEach((m: string) => {
                const varIndex = m.replace(/\D/g, ''); 
                let value = "";
                
                if (variables?.body && variables.body[varIndex]) {
                    value = variables.body[varIndex];
                } else if (varIndex === '1') {
                    value = contactName || 'Cliente';
                }
                
                paramList.push({ type: 'text', text: value || ' ' });
            });
            components.push({ type: 'body', parameters: paramList });
        }
    }

    // Botões do Template
    const buttonsDef = templateStruct.find((c: any) => c.type === 'BUTTONS');
    if (buttonsDef && buttonsDef.buttons) {
        buttonsDef.buttons.forEach((btn: any, index: number) => {
            if (btn.type === 'URL' && btn.url && btn.url.includes('{{1}}')) {
                const suffix = variables?.buttons ? variables.buttons[String(index)] : '';
                if (suffix) {
                    components.push({
                        type: 'button',
                        sub_type: 'url',
                        index: index,
                        parameters: [{ type: 'text', text: suffix }]
                    });
                }
            }
        });
    }

    return {
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: template.name,
        language: { code: template.language || 'pt_BR' },
        components
      }
    };
  }
}