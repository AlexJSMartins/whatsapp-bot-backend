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
    const { body, fromMe, ack, contactId } = createMessageDto;

    return this.prisma.message.create({
      data: {
        body,
        fromMe,
        ack,
        // Conecta a mensagem ao Contato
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

    // Retorna as mensagens ordenadas pela mais antiga primeiro (bom para chat)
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
    // Usado para atualizar o status (ack) da mensagem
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