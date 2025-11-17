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

@Injectable()
export class BotActionsService {
  constructor(
    private prisma: PrismaService,
    private whatsappService: WhatsappService,
    private storageService: StorageService,
    private eventsGateway: EventsGateway,
  ) {}

async findAllContacts() {
    // (No futuro, filtraremos isso por TenantId do usuário logado)
    return this.prisma.contact.findMany({
      orderBy: {
        lastMessageAt: 'desc', // Mais recentes primeiro
      },
    });
  }


  /**
   * 1. Envia uma mensagem de texto manual (atendimento humano)
   */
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
      // ... (data da mensagem)
      data: {
        body: sendMessageDto.text,
        role: 'MODEL',
        status: 'sent',
        type: 'text',
        contactId: contactId,
      },
    });
    // Notifica em tempo real via WebSocket
    this.eventsGateway.emitNewMessage(contactId, newMessage);

    return newMessage;
  }

  /**
   * 2. Pausa ou reativa o bot para um contato
   */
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
    
    // Notifica em tempo real via WebSocket
    this.eventsGateway.emitContactUpdate(updatedContact);

    return updatedContact;
  }

  /**
   * 3. Adiciona ou remove uma tag de um contato
   */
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

  /**
   * 4. (CORRIGIDO) Envia um arquivo de mídia (foto, doc, áudio) do painel
   *
   * Revertemos para a lógica de Envio por URL (Caminho 1),
   * que é a mesma do seu código de produção.
   */
  async sendMediaFromHuman(
    contactId: string,
    file: Express.Multer.File,
    publicUrl: string,
  ) {
    if (!file) {
      throw new BadRequestException('Arquivo não enviado.');
    }

    // 1. Encontra o contato e o tenant
    const contact = await this.findContactAndTenant(contactId);
    const tenantAccessToken = contact.tenant.metaAccessToken!;
    const phoneNumberId = contact.tenant.phoneNumberId!;

    
    // Faz o upload do arquivo para o SERVIDOR DA META para obter um ID.
    console.log(
      `[Meta Upload] Iniciando upload para Meta... (Contato: ${contactId})`,
    );
    const mediaId = await this.whatsappService.uploadMediaToMeta(
      file,
      phoneNumberId,
      tenantAccessToken,
    );
    console.log(`[Meta Upload] Upload concluído. Media ID: ${mediaId}`);
    

    // Faz upload para o HostGator APENAS para o histórico do painel
    // Isso é importante para o seu front-end exibir a mídia.
    let publicUrlForHistory: string;
    try {
      publicUrlForHistory = await this.storageService.uploadFileToHostGator(
        file,
      );
      console.log(
        `[Histórico] Upload para HostGator (painel) concluído: ${publicUrlForHistory}`,
      );
    } catch (storageError) {
      console.error(
        `[Histórico] Falha no upload para HostGator:`,
        storageError,
      );
      publicUrlForHistory = 'falha_no_upload_hostgator';
    }

    // 4. Envia a mensagem para o usuário USANDO O MEDIA ID
    let messageType: MessagePart['type'] = 'document';
    const caption = file.originalname; // Para docs e fallback

    if (file.mimetype.startsWith('image/')) {
      messageType = 'image';
      await this.whatsappService.sendImageMessageById( // <-- Usando '...ById'
        contact.waId,
        mediaId,
        '', // Legenda (opcional)
        tenantAccessToken,
        phoneNumberId,
      );
    } else if (file.mimetype.startsWith('audio/')) {
      messageType = 'audio';
      await this.whatsappService.sendAudioMessageById( // <-- Usando '...ById'
        contact.waId,
        mediaId,
        tenantAccessToken,
        phoneNumberId,
      );
    } else if (file.mimetype.startsWith('video/')) {
      messageType = 'video';
      await this.whatsappService.sendVideoMessageById( // <-- Usando '...ById'
        contact.waId,
        mediaId,
        '', // Legenda (opcional)
        tenantAccessToken,
        phoneNumberId,
      );
    } else {
      messageType = 'document';
      await this.whatsappService.sendDocumentMessageById( // <-- Usando '...ById'
        contact.waId,
        mediaId,
        caption, // Envia o nome original do arquivo como 'filename'
        tenantAccessToken,
        phoneNumberId,
      );
    }

    // 5. Salva a mensagem de mídia no nosso banco de dados
    const newMessage = await this.prisma.message.create({
      // ... (data da mensagem de mídia)
      data: {
        body: caption, // (Certifique-se que 'caption' está definido acima)
        role: 'MODEL',
        status: 'sent',
        type: messageType, // (Certifique-se que 'messageType' está definido acima)
        mediaUrl: publicUrl, // (Certifique-se que 'publicUrl' está definido acima)
        mimeType: file.mimetype,
        contactId: contactId,
      },
    });
    // Notifica em tempo real via WebSocket
    this.eventsGateway.emitNewMessage(contactId, newMessage);

    return newMessage;
  }

  /**
   * 5. (Bônus) Busca as informações de um contato para o painel
   */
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

  // --- FUNÇÃO AUXILIAR INTERNA ---
  private async findContactAndTenant(contactId: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id: contactId },
      include: {
        tenant: true, // Puxa o objeto Tenant relacionado
      },
    });

    if (!contact) {
      throw new NotFoundException(`Contato ${contactId} não encontrado`);
    }
    if (
      !contact.tenant.metaAccessToken ||
      !contact.tenant.phoneNumberId
    ) {
      throw new InternalServerErrorException(
        `Tenant ${contact.tenant.name} não está configurado para envio.`,
      );
    }
    return contact;
  }
}