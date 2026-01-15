// backend/src/bot-actions/bot-actions.service.ts
import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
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
  constructor(
    private prisma: PrismaService,
    private whatsappService: WhatsappService,
    private storageService: StorageService,
    private eventsGateway: EventsGateway,
  ) {}

  async markMessagesAsRead(contactId: string) {
    // 1. Busca mensagens não lidas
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

    // 2. Atualiza no Banco
    await this.prisma.message.updateMany({
      where: {
        contactId,
        role: 'USER',
        status: { not: 'read' },
      },
      data: { status: 'read' },
    });

    // 3. Avisa a Meta (Blue Ticks)
    // Inclui a sessão e tokens necessários para a chamada da API da Meta.
    const contact = await this.prisma.contact.findUnique({ 
        where: { id: contactId },
        include: { 
          tenant: {
            include: { whatsappSession: true } // <--- INCLUI A SESSÃO
          } 
        }
    });

    // Acessa os tokens via whatsappSession relacionada ao Tenant do contato.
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

  // Adicione tenantId como argumento para filtrar
  async findAllContacts(tenantId: string) {
    return this.prisma.contact.findMany({
      where: {
        tenantId: tenantId // <--- FILTRO DE SEGURANÇA OBRIGATÓRIO
      },
      include: {
        // Inclui mensagens não lidas
        _count: {
          select: { 
            messages: { 
              where: { 
                role: 'USER',       
                status: { not: 'read' } 
              } 
            } 
          }
        },
        // Inclui dados do Tenant e da Sessão (para saber qual número recebeu)
        tenant: {
          include: {
            whatsappSession: {
              select: { phoneNumberId: true, name: true, status: true }
            }
          }
        }
      },
      orderBy: {
        lastMessageAt: 'desc', // Mais recentes primeiro
      },
    });
  }

  
  async sendMessageFromHuman(
    contactId: string,
    sendMessageDto: SendMessageDto,
  ) {
    const { text } = sendMessageDto;
    
    // Função auxiliar atualizada retorna a sessão
    const { contact, session } = await this.findContactAndSession(contactId);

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

  async toggleBotStatus(
    contactId: string,
    toggleStatusDto: ToggleStatusDto,
  ) {
    console.log(
      `Atualizando status para ${contactId}: ${toggleStatusDto.status}`,
    );
    const updatedContact = await this.prisma.contact.update({
      where: { id: contactId },
      data: {
        botStatus: toggleStatusDto.status,
      },
    });
    
    this.eventsGateway.emitContactUpdate(updatedContact);

    return updatedContact;
  }

  async handleTagUpdate(contactId: string, updateTagDto: UpdateTagDto) {
    const { tag, action } = updateTagDto;

    if (action === 'add') {
      console.log(`Adicionando tag '${tag}' a ${contactId}`);
      
      // Busca atual para evitar duplicatas (Prisma push não checa unique em array scalar)
      const current = await this.prisma.contact.findUnique({where: {id: contactId}, select: {tags: true}});
      if(current?.tags.includes(tag)) return current;

      return this.prisma.contact.update({
        where: { id: contactId },
        data: {
          tags: {
            push: tag,
          },
        },
      });
    }

    if (action === 'remove') {
      console.log(`Removendo tag '${tag}' de ${contactId}`);
      const contact = await this.prisma.contact.findUnique({
        where: { id: contactId },
        select: { tags: true },
      });

      if (!contact) {
        throw new NotFoundException(`Contato ${contactId} não encontrado`);
      }
      const newTags = contact.tags.filter((t) => t !== tag);

      return this.prisma.contact.update({
        where: { id: contactId },
        data: {
          tags: newTags,
        },
      });
    }
  }

  async sendMediaFromHuman(
    contactId: string,
    file: Express.Multer.File,
    publicUrl: string, 
  ) {
    if (!file) {
      throw new BadRequestException('Arquivo não enviado.');
    }

    // 1. Encontra contato e sessão
    const { contact, session } = await this.findContactAndSession(contactId);
    
    // Tokens vindos da sessão
    const tenantAccessToken = session.accessToken;
    const phoneNumberId = session.phoneNumberId;

    // 2. Upload para a Meta
    console.log(`[Meta Upload] Iniciando upload para Meta... (Contato: ${contactId})`);
    const mediaId = await this.whatsappService.uploadMediaToMeta(
      file,
      phoneNumberId,
      tenantAccessToken,
    );
    console.log(`[Meta Upload] Upload concluído. Media ID: ${mediaId}`);

    // 3. Upload para HostGator
    let publicUrlForHistory: string;
    try {
      publicUrlForHistory = await this.storageService.uploadFileToHostGator(file);
      console.log(`[Histórico] Upload para HostGator concluído: ${publicUrlForHistory}`);
    } catch (storageError) {
      console.error(`[Histórico] Falha no upload para HostGator:`, storageError);
      publicUrlForHistory = '';
    }

    // 4. Envia a mensagem via ID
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

    // 5. Salva no Banco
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

  async getContactInfo(contactId: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        messages: {
          orderBy: {
            timestamp: 'asc',
          },
        },
      },
    });

    if (!contact) {
      throw new NotFoundException(`Contato ${contactId} não encontrado`);
    }
    return contact;
  }

  // =================================================================
  // HELPER PRIVADO ATUALIZADO
  // =================================================================
  // Busca o contato, o tenant e a sessão do whatsapp, validando tudo.
  private async findContactAndSession(contactId: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        tenant: {
          include: { whatsappSession: true } // Traz a sessão junto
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

    // Valida se a sessão existe e tem os tokens
    if (!session || !session.accessToken || !session.phoneNumberId) {
      throw new InternalServerErrorException(
        `Bot "${contact.tenant.name}" não tem uma conexão de WhatsApp válida configurada.`,
      );
    }

    return { contact, session };
  }
}