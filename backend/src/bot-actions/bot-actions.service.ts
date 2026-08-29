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
  // GETTER HÍBRIDO DE TOKEN (USUÁRIO -> FALLBACK SISTEMA)
  // =================================================================
  private getTokenToUse(sessionToken?: string | null): string {
    // 1. Tenta usar o token do usuário primeiro
    if (sessionToken) {
      return sessionToken;
    }

    // 2. Se não tiver token do usuário, tenta o fallback do sistema
    const systemToken = process.env.WHATSAPP_SYSTEM_TOKEN;
    if (systemToken) {
      this.logger.warn('Aviso: Usando WHATSAPP_SYSTEM_TOKEN como fallback.');
      return systemToken;
    }

    // 3. Se nenhum dos dois existir, lança erro
    this.logger.error('Nenhum token válido encontrado (nem do usuário, nem do sistema).');
    throw new InternalServerErrorException('Erro de configuração de token do WhatsApp.');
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
    

   if ( session && session.phoneNumberId) { 
      const token = this.getTokenToUse(session.accessToken);
      unreadMessages.forEach(msg => {
        if (msg.wamid) {
          this.whatsappService.markMessageAsRead(
            msg.wamid,
            token, 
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
    const { contact, session, token } = await this.findContactAndSession(contactId);

    // TRAVA DE PAGAMENTO DO TENANT 
    this.checkTenantStatusOrFail(contact.tenant);

    // REGRA DA JANELA DE 24H
    await this.validate24hWindowOrFail(contact);
    
    // 1. Captura a resposta da Meta (que contém o ID)
    const metaResponse = await this.whatsappService.sendTextMessage(
      contact.waId,
      text,
      token, // Usa o token híbrido (usuário ou sistema)
      session.phoneNumberId,
    );

    // 2. Usa a função auxiliar para salvar com o WAMID e emitir o Socket
    return this.saveAndEmitMessage(contactId, contact.tenantId, metaResponse, {
      body: sendMessageDto.text,
      type: 'text',
    });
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
    // 1. Usa o helper para pegar TUDO de uma vez (Contato, Sessão e Token)
    const { contact, session, token } = await this.findContactAndSession(contactId);

    if (!contact) {
      throw new NotFoundException('Contato não encontrado');
    }

    if (contact.tenantId !== tenantId) {
      throw new NotFoundException(
        'Contato não pertence ao tenant logado',
      );
    }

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

    let metaResponse;
    try {
      // 2. Captura a resposta da Meta (que contém o ID do template enviado)
      metaResponse = await this.whatsappService.sendTemplateMessageDynamic(
        contact.waId,
        data.templateName,
        data.language,
        parameters,
        token, // Usa o token híbrido (usuário ou sistema)
        session.phoneNumberId,
      );
    } catch (error: any) {
      this.logger.error(
        'Erro ao enviar template',
        error.message,
      );
      throw new BadRequestException(error.message);
    }

    // 3. Usa a função auxiliar para salvar com o WAMID e emitir o Socket
    return this.saveAndEmitMessage(contactId, contact.tenantId, metaResponse, {
      body: `[Template: ${data.templateName}]`,
      type: 'template',
      templateName: data.templateName,
      isTemplate: true,
    });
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

    const { contact, session, token } = await this.findContactAndSession(contactId);

    // TRAVA DE PAGAMENTO DO TENANT
    this.checkTenantStatusOrFail(contact.tenant);

    // REGRA DA JANELA DE 24H
    await this.validate24hWindowOrFail(contact);

    const phoneNumberId = session.phoneNumberId;

    // 1. Faz o upload para a Meta e pega o Media ID
    const mediaId = await this.whatsappService.uploadMediaToMeta(
      file,
      phoneNumberId,
      token, 
    );

    // 2. Upload HostGator para salvar no histórico
    let publicUrlForHistory: string;
    try {
      publicUrlForHistory = await this.storageService.uploadFile(file);
    } catch (storageError) {
      console.error(`[Histórico] Falha no upload para HostGator:`, storageError);
      publicUrlForHistory = '';
    }

    let messageType: MessagePart['type'] = 'document';
    const caption = file.originalname;
    
    //  Criamos a variável para guardar a resposta
    let metaResponse;

    // 3. Dispara para a Meta e salva o recibo (metaResponse)
    if (file.mimetype.startsWith('image/')) {
      messageType = 'image';
      metaResponse = await this.whatsappService.sendImageMessageById(
        contact.waId,
        mediaId,
        '',
        token,
        phoneNumberId,
      );
    } else if (file.mimetype.startsWith('audio/')) {
      messageType = 'audio';
      metaResponse = await this.whatsappService.sendAudioMessageById(
        contact.waId,
        mediaId,
        token,
        phoneNumberId,
      );
    } else if (file.mimetype.startsWith('video/')) {
      messageType = 'video';
      metaResponse = await this.whatsappService.sendVideoMessageById(
        contact.waId,
        mediaId,
        '',
        token,
        phoneNumberId,
      );
    } else {
      messageType = 'document';
      metaResponse = await this.whatsappService.sendDocumentMessageById(
        contact.waId,
        mediaId,
        caption,
        token,
        phoneNumberId,
      );
    }

    // 4. Usa a função auxiliar para salvar com o WAMID e emitir o Socket
    return this.saveAndEmitMessage(contactId, contact.tenantId, metaResponse, {
      body: caption,
      type: messageType,
      mediaUrl: publicUrlForHistory || publicUrl,
      mimeType: file.mimetype,
    });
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
  // HELPER PRIVADO para buscar Contato, Sessão e Token de uma vez só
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
      throw new InternalServerErrorException(`Bot "${contact.tenant.name}" não tem conexão válida.`);
    }

    // GERA O TOKEN AQUI UMA ÚNICA VEZ!
    const token = this.getTokenToUse(session.accessToken);

    return { contact, session, token };
  }

  // 3. Novo Helper para ações do n8n (API)
  private async findApiContext(apiKey: string, phone: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { apiKey }, include: { whatsappSession: true }
    });
    if (!tenant) throw new BadRequestException('Chave de API inválida.');
    this.checkTenantStatusOrFail(tenant);

    const contact = await this.prisma.contact.findFirst({
      where: { tenantId: tenant.id, waId: phone }
    });
    if (!contact) throw new NotFoundException('Contato não encontrado para este telefone.');
    await this.validate24hWindowOrFail(contact);

    const session = tenant.whatsappSession;
    if (!session || !session.phoneNumberId) {
      throw new InternalServerErrorException('WhatsApp não configurado para este bot.');
    }

    // GERA O TOKEN AQUI UMA ÚNICA VEZ!
    const token = this.getTokenToUse(session.accessToken);

    return { tenant, contact, session, token };
  }
  // =================================================================
  // 8. Enviar Mensagem via API (Para o n8n usar)
  // =================================================================
  async sendMessageFromApi(apiKey: string, phone: string, text: string, mediaUrl?: string) {
    // 1. O Novo Helper resolve TODAS as validações, buscas e o token em uma linha!
    const { contact, session, token } = await this.findApiContext(apiKey, phone);
    
    let messageType = 'text';
    let metaResponse; //  AQUI: Preparando para capturar a resposta

    if (mediaUrl) {
      const isImage = mediaUrl.match(/\.(jpeg|jpg|gif|png)$/i) != null;
      if (isImage) {
        messageType = 'image';
        metaResponse = await this.whatsappService.sendImageMessage(
          contact.waId, mediaUrl, text, token, session.phoneNumberId
        );
      } else {
        messageType = 'document';
        metaResponse = await this.whatsappService.sendDocumentMessage(
          contact.waId, mediaUrl, 'Arquivo', token, session.phoneNumberId
        );
        if (text) {
          // Se tiver texto com o documento, ele manda o texto logo em seguida
          // Vamos capturar o wamid do texto para rastrear a leitura
          metaResponse = await this.whatsappService.sendTextMessage(
            contact.waId, text, token, session.phoneNumberId
          );
        }
      }
    } else {
      metaResponse = await this.whatsappService.sendTextMessage(
        contact.waId, text, token, session.phoneNumberId
      );
    }
  
    // 2. Usa a função auxiliar para salvar com o WAMID e emitir o Socket
    const newMessage = await this.saveAndEmitMessage(contact.id, contact.tenantId, metaResponse, {
      body: text || '[Mídia Enviada]',
      type: messageType,
      mediaUrl: mediaUrl || null,
    });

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
    // 1. Usa o Helper para validar a chave, achar o cliente e pegar o Token!
    const { contact, session, token } = await this.findApiContext(apiKey, phone);

    // Monta as variáveis (ex: {{1}} vira o Nome, {{2}} vira a Hora)
    const parameters: { type: "text"; text: string }[] = variables && variables.length > 0
      ? variables.map((v) => ({ type: 'text', text: v }))
      : [{ type: 'text', text: (contact.name || 'Cliente').split(' ')[0] }];

    let metaResponse; // AQUI: Preparando para capturar a resposta
    
    try {
      metaResponse = await this.whatsappService.sendTemplateMessageDynamic(
        contact.waId,
        templateName,
        language,
        parameters,
        token, // Usa o token híbrido (usuário ou sistema)
        session.phoneNumberId,
      );
    } catch (error: any) {
      this.logger.error('Erro ao enviar template via API n8n', error.message);
      throw new BadRequestException(error.message);
    }

    // 2. Usa a função auxiliar para salvar com o WAMID e emitir o Socket
    const message = await this.saveAndEmitMessage(contact.id, contact.tenantId, metaResponse, {
      body: `[Lembrete de Agenda: ${templateName}]`,
      type: 'template',
      templateName: templateName,
      isTemplate: true,
    });

    return { success: true, message: 'Template enviado com sucesso!', data: message };
  }

  // =================================================================
  // HELPER WAMID: Salva a mensagem com WAMID e emite o Socket
  // =================================================================
  private async saveAndEmitMessage(
    contactId: string,
    tenantId: string,
    metaResponse: any,
    messageData: any
  ) {
    // 1. Extrai o WAMID da resposta da Meta de forma segura
    let wamid = null;
    if (metaResponse?.messages && metaResponse.messages.length > 0) {
      wamid = metaResponse.messages[0].id;
    }

    // 2. Salva no banco injetando o WAMID automaticamente
    const newMessage = await this.prisma.message.create({
      data: {
        contactId,
        role: 'MODEL',
        status: 'sent',
        wamid: wamid, // <--- A mágica centralizada aqui!
        ...messageData, // Espalha o resto dos dados (type, body, mediaUrl, etc)
      },
    });

    // 3. Já emite o Socket para o Frontend atualizar a tela
    this.eventsGateway.emitNewMessage(tenantId, contactId, newMessage);

    return newMessage;
  }
}