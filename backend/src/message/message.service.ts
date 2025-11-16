// backend/src/message/message.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { PrismaService } from 'src/prisma/prisma.service';


@Injectable()
export class MessageService {
  constructor(private prisma: PrismaService) {}

  // ---
  // LÓGICA PRINCIPAL: CRIAR UMA NOVA MENSAGEM
  // ---
  create(createMessageDto: CreateMessageDto) {
    // 1. Pegue os NOVOS campos do DTO
    const {
      body,
      role, // <-- Substituiu 'fromMe'
      contactId,
      status, // <-- Substituiu 'ack'
      type,
      mediaUrl,
      mimeType,
    } = createMessageDto;

    return this.prisma.message.create({
      data: {
        body,
        role,     // 2. Salve 'role'
        status,   // 3. Salve 'status'
        type,
        mediaUrl,
        mimeType,
        // (As colunas 'fromMe' e 'ack' foram removidas)
        contact: {
          connect: { id: contactId },
        },
      },
    });
  }

  // ---
  // BUSCAR TODAS (Modificado para filtrar por Contato)
  // ---
  async findAllByContact(contactId: string) {
    if (!contactId) {
      throw new BadRequestException('O ID do Contato é obrigatório');
    }

    return this.prisma.message.findMany({
      where: {
        contactId: contactId,
      },
      orderBy: {
        timestamp: 'asc',
      },
    });
  }

  // ---
  // MÉTODOS CRUD PADRÃO
  // ---

  async findOne(id: string) {
    const message = await this.prisma.message.findUnique({
      where: { id },
    });

    if (!message) {
      throw new NotFoundException(`Mensagem com ID "${id}" não encontrada`);
    }
    return message;
  }

  update(id: string, updateMessageDto: UpdateMessageDto) {
    // Nota: O UpdateMessageDto também precisará ser atualizado
    // para remover 'ack' e 'fromMe', mas ele não está causando
    // o erro de compilação agora.
    return this.prisma.message.update({
      where: { id },
      data: updateMessageDto,
    });
  }

  remove(id: string) {
    return this.prisma.message.delete({
      where: { id },
    });
  }
}