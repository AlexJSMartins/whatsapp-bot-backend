// backend/src/bot-actions/bot-actions.service.ts
import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { StorageService } from 'src/utils/storage/storage.service';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { SendMessageDto } from './dto/send-message.dto';
import { ToggleStatusDto } from './dto/toggle-status.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { MessagePart } from 'src/utils/bot.types';
import { EventsGateway } from 'src/events/events.gateway';
import { Express } from 'express';

@Injectable()
export class BotActionsService {
  private readonly logger = new Logger(BotActionsService.name);

  constructor(
    private prisma: PrismaService,
    private whatsappService: WhatsappService,
    private storageService: StorageService,
    private eventsGateway: EventsGateway,
  ) { }

  // =================================================================
  // GETTER DO TOKEN DO SISTEMA
  // =================================================================
  private get systemToken(): string {
    const token = process.env.WHATSAPP_SYSTEM_TOKEN;
    if (!token) {
      this.logger.error('WHATSAPP_SYSTEM_TOKEN não encontrado no arquivo .env');
      throw new InternalServerErrorException('Erro de configuração do WhatsApp no servidor.');
    }
    return token;
  }

  // Método auxiliar para verificar saúde do Tenant
  private checkTenantStatusOrFail(tenant: any) {
    const validStatuses = ['ACTIVE', 'TRIAL'];

    // Se não for ATIVO ou TRIAL, bloqueia
    if (!validStatuses.includes(tenant.status)) {
      throw new BadRequestException(
        `Sua conta está com status: ${tenant.status}. Regularize seu pagamento para enviar mensagens.`
      );
    }

    // Se for TRIAL ou ACTIVE, verifica se venceu a data
    if (tenant.expiresAt && new Date(tenant.expiresAt) < new Date()) {
      throw new BadRequestException(
        'Seu plano expirou. Renove sua assinatura para continuar.'
      );
    }
  }
  async getTenantStatus(userId: string) {
    // PROTEÇÃO: Se userId vier nulo/undefined, retorna erro logo de cara
    if (!userId) {
      this.logger.error('[getTenantStatus] userId is undefined');
      throw new BadRequestException('User ID not provided');
    }

    // Busca o usuário e seu tenant de forma limpa
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId // Passa o ID diretamente
      },
      include: {
        tenant: true
      },
    });

    if (!user || !user.tenant) {
      // Se não achou usuário ou ele não tem tenant, considera banido
      return { status: 'BANNED' };
    }

    const { status, expiresAt } = user.tenant;
    const now = new Date();

    // Lógica de Ouro: Se a data venceu, retorna OVERDUE
    if (expiresAt && new Date(expiresAt) < now) {
      return { status: 'OVERDUE' };
    }

    return { status };
  }


  // VALIDAÇÃO DA JANELA DE 24H
  private async validate24hWindowOrFail(contact: any) {
    if (!contact.lastCustomerMessageAt) {
      // Nunca falou → considera fechado
      throw new BadRequestException(
        'Janela de 24h encerrada. Envie um template aprovado.'
      );
    }

    const diffHours =
      (Date.now() - new Date(contact.lastCustomerMessageAt).getTime()) /
      (1000 * 60 * 60);

    const windowOpen = diffHours < 24;

    if (!windowOpen) {
      // Fecha no banco (fonte da verdade)
      await this.prisma.contact.update({
        where: { id: contact.id },
        data: { is24hWindowOpen: false },
      });

      // Atualiza frontend em tempo real
      this.eventsGateway.emitContactUpdate({
        id: contact.id,
        is24hWindowOpen: false,
        lastCustomerMessageAt: contact.lastCustomerMessageAt,
        tenantId: contact.tenantId,
        botStatus: contact.botStatus,
      });

      throw new BadRequestException(
        'Janela de 24h encerrada. Envie um template aprovado.'
      );
    }
  }


  // 1. Marcar como Lido
  async markMessagesAsRead(contactId: string) {
    const unreadMessages = await this.prisma.message.findMany({
      where: {
        contactId,
        role: 'USER',
        status: { not: 'read' },
      },
      select: { id: true, wamid: true }
    });

    if (unreadMessages.length === 0) {
      return { message: 'Nenhuma mensagem pendente.' };
    }

    await this.prisma.message.updateMany({
      where: {
        contactId,
        role: 'USER',
        status: { not: 'read' },
      },
      data: { status: 'read' },
    });

    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        tenant: {
          include: { whatsappSession: true }
        }
      }
    });

    const session = contact?.tenant?.whatsappSession;
    

   if (this.systemToken && session?.phoneNumberId) { 
      unreadMessages.forEach(msg => {
        if (msg.wamid) {
          this.whatsappService.markMessageAsRead(
            msg.wamid,
            this.systemToken, 
            session.phoneNumberId
          ).catch(e => console.error("Erro ao marcar lido na Meta:", e.message));
        }
      });
    }

    return { success: true, count: unreadMessages.length };
  }

  // 2. Listar Contatos
  async findAllContacts(tenantId: string) {
    return this.prisma.contact.findMany({
      where: { tenantId },
      include: {
        _count: {
          select: {
            messages: {
              where: { role: 'USER', status: { not: 'read' } }
            }
          }
        },
        tenant: {
          include: {
            whatsappSession: {
              select: { phoneNumberId: true, name: true, status: true }
            }
          }
        }
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  // 3. Enviar Texto
  async sendMessageFromHuman(
    contactId: string,
    sendMessageDto: SendMessageDto,
  ) {
    const { text } = sendMessageDto;
    const { contact, session } = await this.findContactAndSession(contactId);

    // TRAVA DE PAGAMENTO DO TENANT 
    this.checkTenantStatusOrFail(contact.tenant);

    // REGRA DA JANELA DE 24H
    await this.validate24hWindowOrFail(contact);
    

    // Condição de segurança extra: se por algum motivo o token infinito não estiver configurado, lançamos um erro claro (isso evita que o sistema tente enviar mensagens sem token e falhe silenciosamente)
    if (!this.systemToken) {
      throw new InternalServerErrorException('WHATSAPP_SYSTEM_TOKEN não configurado no .env');
    }

    await this.whatsappService.sendTextMessage(
      contact.waId,
      text,
      this.systemToken,
      session.phoneNumberId,
    );

    const newMessage = await this.prisma.message.create({
      data: {
        body: sendMessageDto.text,
        role: 'MODEL',
        status: 'sent',
        type: 'text',
        contactId: contactId,
      },
    });

    this.eventsGateway.emitNewMessage(contactId, contact.tenantId, newMessage);
    return newMessage;
  }

  // 4. Enviar Template (CORRIGIDO)
  async sendTemplate(
    tenantId: string,
    contactId: string,
    data: {
      templateName: string;
      language: string;
      variables?: string[];
    },
  ) {
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        tenant: {
          include: { whatsappSession: true },
        },
      },
    });

    if (!contact) {
      throw new NotFoundException('Contato não encontrado');
    }

    if (contact.tenantId !== tenantId) {
      throw new NotFoundException(
        'Contato não pertence ao tenant logado',
      );
    }

    const session = contact.tenant?.whatsappSession;

    if (!session?.accessToken || !session?.phoneNumberId) {
      throw new InternalServerErrorException(
        'Sessão do WhatsApp inválida',
      );
    }
    // TRAVA DE PAGAMENTO
    this.checkTenantStatusOrFail(contact.tenant);


    const parameters: { type: "text"; text: string }[] =
      data.variables && data.variables.length > 0
        ? data.variables.map((v) => ({ type: 'text', text: v }))
        : [
          {
            type: 'text',
            text: (contact.name || 'Cliente').split(' ')[0],
          },
        ];

    

    try {
      await this.whatsappService.sendTemplateMessageDynamic(
        contact.waId,
        data.templateName,
        data.language,
        parameters,
        this.systemToken,
        session.phoneNumberId,
      );
    } catch (error: any) {
      this.logger.error(
        'Erro ao enviar template',
        error.message,
      );
      throw new BadRequestException(error.message);
    }

    const message = await this.prisma.message.create({
      data: {
        contactId,
        role: 'MODEL',
        body: `[Template: ${data.templateName}]`,
        type: 'template',
        status: 'sent',
        templateName: data.templateName,
        isTemplate: true,
      },
    });

    this.eventsGateway.emitNewMessage(contactId, contact.tenantId, message);
    return message;
  }

  // 5. Enviar Mídia
  async sendMediaFromHuman(
    contactId: string,
    file: Express.Multer.File,
    publicUrl?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Arquivo não enviado.');
    }

    const { contact, session } = await this.findContactAndSession(contactId);

    // TRAVA DE PAGAMENTO DO TENANT
    this.checkTenantStatusOrFail(contact.tenant);

    // REGRA DA JANELA DE 24H
    await this.validate24hWindowOrFail(contact);

   
    const phoneNumberId = session.phoneNumberId;

    //console.log(`[Meta Upload] Iniciando upload para Meta... (Contato: ${contactId})`);

    const mediaId = await this.whatsappService.uploadMediaToMeta(
      file,
      phoneNumberId,
      this.systemToken,
    );

    //console.log(`[Meta Upload] Upload concluído. Media ID: ${mediaId}`);

    // Upload HostGator
    let publicUrlForHistory: string;
    try {
      publicUrlForHistory = await this.storageService.uploadFileToHostGator(file);
      //console.log(`[Histórico] Upload para HostGator concluído: ${publicUrlForHistory}`);
    } catch (storageError) {
      console.error(`[Histórico] Falha no upload para HostGator:`, storageError);
      publicUrlForHistory = '';
    }

    let messageType: MessagePart['type'] = 'document';
    const caption = file.originalname;

    if (file.mimetype.startsWith('image/')) {
      messageType = 'image';
      await this.whatsappService.sendImageMessageById(
        contact.waId,
        mediaId,
        '',
        this.systemToken,
        phoneNumberId,
      );
    } else if (file.mimetype.startsWith('audio/')) {
      messageType = 'audio';
      await this.whatsappService.sendAudioMessageById(
        contact.waId,
        mediaId,
        this.systemToken,
        phoneNumberId,
      );
    } else if (file.mimetype.startsWith('video/')) {
      messageType = 'video';
      await this.whatsappService.sendVideoMessageById(
        contact.waId,
        mediaId,
        '',
        this.systemToken,
        phoneNumberId,
      );
    } else {
      messageType = 'document';
      await this.whatsappService.sendDocumentMessageById(
        contact.waId,
        mediaId,
        caption,
        this.systemToken,
        phoneNumberId,
      );
    }

    const newMessage = await this.prisma.message.create({
      data: {
        body: caption,
        role: 'MODEL',
        status: 'sent',
        type: messageType,
        mediaUrl: publicUrlForHistory || publicUrl,
        mimeType: file.mimetype,
        contactId: contactId,
      },
    });

    this.eventsGateway.emitNewMessage(contactId, contact.tenantId, newMessage);
    return newMessage;
  }

  // 6. Alterar Status do Bot
  async toggleBotStatus(
    contactId: string,
    toggleStatusDto: ToggleStatusDto,
  ) {
    /* console.log(
      `Atualizando status para ${contactId}: ${toggleStatusDto.status}`,
    ); */
    const updatedContact = await this.prisma.contact.update({
      where: { id: contactId, },
      data: {
        botStatus: toggleStatusDto.status,
      },
    });


    this.eventsGateway.emitContactUpdate({
      id: updatedContact.id,
      tenantId: updatedContact.tenantId,
      botStatus: updatedContact.botStatus ?? undefined,
      is24hWindowOpen: updatedContact.is24hWindowOpen,
      lastMessageAt: updatedContact.lastMessageAt ?? undefined,
      lastCustomerMessageAt: updatedContact.lastCustomerMessageAt ?? undefined,
    });
    return updatedContact;
  }

  // 7. Gerenciar Tags
  async handleTagUpdate(contactId: string, updateTagDto: UpdateTagDto) {
    const { tag, action } = updateTagDto;

    if (action === 'add') {
      const current = await this.prisma.contact.findUnique({ where: { id: contactId }, select: { tags: true } });
      if (current?.tags.includes(tag)) return current;

      return this.prisma.contact.update({
        where: { id: contactId },
        data: { tags: { push: tag } },
      });
    }

    if (action === 'remove') {
      const contact = await this.prisma.contact.findUnique({
        where: { id: contactId },
        select: { tags: true },
      });

      if (!contact) throw new NotFoundException(`Contato ${contactId} não encontrado`);

      const newTags = contact.tags.filter((t) => t !== tag);

      return this.prisma.contact.update({
        where: { id: contactId },
        data: { tags: newTags },
      });
    }
  }

  async getContactInfo(contactId: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        messages: {
          orderBy: { timestamp: 'asc' },
        },
      },
    });

    if (!contact) {
      throw new NotFoundException(`Contato ${contactId} não encontrado`);
    }
    return contact;
  }

  // =================================================================
  // HELPER PRIVADO
  // =================================================================
  private async findContactAndSession(contactId: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        tenant: {
          include: { whatsappSession: true }
        },
      },
    });

    if (!contact) {
      throw new NotFoundException(`Contato ${contactId} não encontrado`);
    }

    if (!contact.tenant) {
      throw new InternalServerErrorException(`Contato sem Tenant vinculado.`);
    }

    const session = contact.tenant.whatsappSession;

    if (!session || !session.phoneNumberId) {
      throw new InternalServerErrorException(
        `Bot "${contact.tenant.name}" não tem uma conexão de WhatsApp válida configurada.`,
      );
    }

    return { contact, session };
  }

  // =================================================================
  // 8. Enviar Mensagem via API (Para o n8n usar)
  // =================================================================
  async sendMessageFromApi(apiKey: string, phone: string, text: string, mediaUrl?: string) {
    // 1. Acha o Tenant pela Chave de API
    const tenant = await this.prisma.tenant.findUnique({
      where: { apiKey },
      include: { whatsappSession: true }
    });

    if (!tenant) {
      throw new BadRequestException('Chave de API inválida.');
    }

    // 2. Trava de Pagamento
    this.checkTenantStatusOrFail(tenant);

    // 3. Acha o Contato usando o telefone (waId) e o tenantId
    const contact = await this.prisma.contact.findFirst({
      where: {
        tenantId: tenant.id,
        waId: phone
      }
    });

    if (!contact) {
      throw new NotFoundException('Contato não encontrado para este telefone.');
    }

    // 4. Valida a janela de 24h
    await this.validate24hWindowOrFail(contact);

    const session = tenant.whatsappSession;
    if (!session || !session.phoneNumberId) {
      throw new InternalServerErrorException('WhatsApp não configurado para este bot.');
    }
    
    let messageType = 'text';

    // ==============================================================
    // 5.LÓGICA: ENVIO HÍBRIDO (MÍDIA OU TEXTO)
    // ==============================================================
    
    

    if (mediaUrl) {
      // Verifica pela extensão da URL se é imagem ou documento
      const isImage = mediaUrl.match(/\.(jpeg|jpg|gif|png)$/i) != null;
      
      if (isImage) {
        messageType = 'image';
        await this.whatsappService.sendImageMessage(
          contact.waId, mediaUrl, text, this.systemToken, session.phoneNumberId
        );
      } else {
        messageType = 'document';
        // Assume que é PDF/Documento. O text vai como nome do arquivo.
        await this.whatsappService.sendDocumentMessage(
          contact.waId, mediaUrl, 'Arquivo', this.systemToken, session.phoneNumberId
        );
        // Se houver legenda (text), mandamos logo em seguida como uma mensagem separada
        if (text) {
          await this.whatsappService.sendTextMessage(
            contact.waId, text, this.systemToken, session.phoneNumberId
          );
        }
      }
    } else {
      // Se não tem mediaUrl, manda só o texto normal
      await this.whatsappService.sendTextMessage(
        contact.waId, text, this.systemToken, session.phoneNumberId
      );
    }

    // 6. Salva no banco para aparecer no painel de chat
    const newMessage = await this.prisma.message.create({
      data: {
        body: text || '[Mídia Enviada]',
        role: 'MODEL',
        status: 'sent',
        type: messageType,
        mediaUrl: mediaUrl || null,
        contactId: contact.id,
      },
    });

    // 7. Atualiza a tela em tempo real
    this.eventsGateway.emitNewMessage(contact.id, contact.tenantId, newMessage);
    return { success: true, message: 'Ação executada pelo n8n com sucesso!', data: newMessage };
  }

  // =================================================================
  // 9. Enviar TEMPLATE via API (Para Lembretes do n8n)
  // =================================================================
  async sendTemplateFromApi(
    apiKey: string,
    phone: string,
    templateName: string,
    language: string,
    variables: string[]
  ) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { apiKey },
      include: { whatsappSession: true }
    });

    if (!tenant) throw new BadRequestException('Chave de API inválida.');
    this.checkTenantStatusOrFail(tenant); // Trava de pagamento mantida!

    const contact = await this.prisma.contact.findFirst({
      where: { tenantId: tenant.id, waId: phone }
    });

    if (!contact) throw new NotFoundException('Contato não encontrado para este telefone.');

    const session = tenant.whatsappSession;
    if (!session || !session.phoneNumberId) {
      throw new InternalServerErrorException('WhatsApp não configurado.');
    }

    // Monta as variáveis (ex: {{1}} vira o Nome, {{2}} vira a Hora)
    const parameters: { type: "text"; text: string }[] = variables && variables.length > 0
      ? variables.map((v) => ({ type: 'text', text: v }))
      : [{ type: 'text', text: (contact.name || 'Cliente').split(' ')[0] }];

    
    

    try {
      await this.whatsappService.sendTemplateMessageDynamic(
        contact.waId,
        templateName,
        language,
        parameters,
        this.systemToken,
        session.phoneNumberId,
      );
    } catch (error: any) {
      this.logger.error('Erro ao enviar template via API n8n', error.message);
      throw new BadRequestException(error.message);
    }

    // Salva no CRM
    const message = await this.prisma.message.create({
      data: {
        contactId: contact.id,
        role: 'MODEL',
        body: `[Lembrete de Agenda: ${templateName}]`,
        type: 'template',
        status: 'sent',
        templateName: templateName,
        isTemplate: true,
      },
    });

    this.eventsGateway.emitNewMessage(contact.id, contact.tenantId, message);
    return { success: true, message: 'Template enviado com sucesso!', data: message };
  }
}