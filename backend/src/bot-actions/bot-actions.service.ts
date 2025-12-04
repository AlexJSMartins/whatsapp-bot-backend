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
    // 1. Busca mensagens não lidas deste contato no banco
    const unreadMessages = await this.prisma.message.findMany({
      where: {
        contactId,
        role: 'USER',
        status: { not: 'read' }, // Filtra apenas as que não estão 'read'
      },
      select: { id: true, wamid: true } // usar apenas id disponível no schema
    });

    if (unreadMessages.length === 0) {
      return { message: 'Nenhuma mensagem pendente.' };
    }

    // 2. Atualiza no Banco de Dados para 'read'
    await this.prisma.message.updateMany({
      where: {
        contactId,
        role: 'USER',
        status: { not: 'read' },
      },
      data: { status: 'read' },
    });

    // 3. Opcional: Avisa a API do WhatsApp (Blue Ticks) para cada mensagem
    // (Fazemos isso em background para não travar a resposta da API)
    const contact = await this.prisma.contact.findUnique({ 
        where: { id: contactId },
        include: { tenant: true }
    });

    if (contact && contact.tenant?.metaAccessToken && contact.tenant?.phoneNumberId) {
        unreadMessages.forEach(msg => {
            if (msg.wamid) {
                this.whatsappService.markMessageAsRead(
                    msg.wamid,
                    contact.tenant.metaAccessToken!, 
                    contact.tenant.phoneNumberId!
                ).catch(e => console.error("Erro ao marcar lido na Meta:", e.message));
            }
        });
    }

    return { success: true, count: unreadMessages.length };
  }

  async findAllContacts() {
    return this.prisma.contact.findMany({
      include: {
        // Inclui a contagem de mensagens NÃO LIDAS
        _count: {
          select: { 
            messages: { 
              where: { 
                role: 'USER',       
                status: { not: 'read' } 
              } 
            } 
          }
        }
      },
      orderBy: {
        lastMessageAt: 'desc',
      },
    });
  }

  async sendMessageFromHuman(
    contactId: string,
    sendMessageDto: SendMessageDto,
  ) {
    const { text } = sendMessageDto;
    const contact = await this.findContactAndTenant(contactId);

    await this.whatsappService.sendTextMessage(
      contact.waId,
      text,
      contact.tenant.metaAccessToken!,
      contact.tenant.phoneNumberId!,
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

  // =================================================================
  // CORREÇÃO AQUI NA FUNÇÃO ABAIXO
  // =================================================================
  async sendMediaFromHuman(
    contactId: string,
    file: Express.Multer.File,
    publicUrl: string, // Esta variável vem vazia do controller às vezes
  ) {
    if (!file) {
      throw new BadRequestException('Arquivo não enviado.');
    }

    // 1. Encontra o contato e o tenant
    const contact = await this.findContactAndTenant(contactId);
    const tenantAccessToken = contact.tenant.metaAccessToken!;
    const phoneNumberId = contact.tenant.phoneNumberId!;

    // 2. Upload para a Meta (Para obter ID)
    console.log(`[Meta Upload] Iniciando upload para Meta... (Contato: ${contactId})`);
    const mediaId = await this.whatsappService.uploadMediaToMeta(
      file,
      phoneNumberId,
      tenantAccessToken,
    );
    console.log(`[Meta Upload] Upload concluído. Media ID: ${mediaId}`);

    // 3. Upload para HostGator (Para o Histórico do Painel)
    let publicUrlForHistory: string;
    try {
      // Fazemos o upload aqui e guardamos o resultado na variável 'publicUrlForHistory'
      publicUrlForHistory = await this.storageService.uploadFileToHostGator(file);
      console.log(`[Histórico] Upload para HostGator concluído: ${publicUrlForHistory}`);
    } catch (storageError) {
      console.error(`[Histórico] Falha no upload para HostGator:`, storageError);
      publicUrlForHistory = '';
    }

    // 4. Envia a mensagem para o WhatsApp via ID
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

    // 5. SALVA NO BANCO DE DADOS
    // AQUI ESTAVA O ERRO: Você usava 'publicUrl' em vez de 'publicUrlForHistory'
    const newMessage = await this.prisma.message.create({
      data: {
        body: caption,
        role: 'MODEL',
        status: 'sent',
        type: messageType,
        
        // CORREÇÃO: Usar a variável que recebeu o link da HostGator no passo 3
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

  private async findContactAndTenant(contactId: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        tenant: true,
      },
    });

    if (!contact) {
      throw new NotFoundException(`Contato ${contactId} não encontrado`);
    }
    if (!contact.tenant.metaAccessToken || !contact.tenant.phoneNumberId) {
      throw new InternalServerErrorException(
        `Tenant ${contact.tenant.name} não está configurado para envio.`,
      );
    }
    return contact;
  }
}