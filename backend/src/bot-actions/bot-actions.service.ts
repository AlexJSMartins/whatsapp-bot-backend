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
  ) {}
  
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

    if (session?.accessToken && session?.phoneNumberId) {
        unreadMessages.forEach(msg => {
            if (msg.wamid) {
                this.whatsappService.markMessageAsRead(
                    msg.wamid,
                    session.accessToken,  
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

    await this.whatsappService.sendTextMessage(
      contact.waId,
      text,
      session.accessToken, 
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
    
    this.eventsGateway.emitNewMessage(contactId, newMessage);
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
        session.accessToken,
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

    this.eventsGateway.emitNewMessage(contactId, message);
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
    
    const tenantAccessToken = session.accessToken;
    const phoneNumberId = session.phoneNumberId;

    //console.log(`[Meta Upload] Iniciando upload para Meta... (Contato: ${contactId})`);
    
    const mediaId = await this.whatsappService.uploadMediaToMeta(
      file,
      phoneNumberId,
      tenantAccessToken,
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
        tenantAccessToken,
        phoneNumberId,
      );
    } else if (file.mimetype.startsWith('audio/')) {
      messageType = 'audio';
      await this.whatsappService.sendAudioMessageById(
        contact.waId,
        mediaId,
        tenantAccessToken,
        phoneNumberId,
      );
    } else if (file.mimetype.startsWith('video/')) {
      messageType = 'video';
      await this.whatsappService.sendVideoMessageById(
        contact.waId,
        mediaId,
        '', 
        tenantAccessToken,
        phoneNumberId,
      );
    } else {
      messageType = 'document';
      await this.whatsappService.sendDocumentMessageById(
        contact.waId,
        mediaId,
        caption, 
        tenantAccessToken,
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

    this.eventsGateway.emitNewMessage(contactId, newMessage);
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
      where: { id: contactId },
      data: {
        botStatus: toggleStatusDto.status,
      },
    });
    
    this.eventsGateway.emitContactUpdate(updatedContact);
    return updatedContact;
  }

  // 7. Gerenciar Tags
  async handleTagUpdate(contactId: string, updateTagDto: UpdateTagDto) {
    const { tag, action } = updateTagDto;

    if (action === 'add') {
      const current = await this.prisma.contact.findUnique({where: {id: contactId}, select: {tags: true}});
      if(current?.tags.includes(tag)) return current;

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

    if (!session || !session.accessToken || !session.phoneNumberId) {
      throw new InternalServerErrorException(
        `Bot "${contact.tenant.name}" não tem uma conexão de WhatsApp válida configurada.`,
      );
    }

    return { contact, session };
  }
}