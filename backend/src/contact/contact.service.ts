import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ContactService {
  constructor(private prisma: PrismaService) {}

  // ---
  // LÓGICA PRINCIPAL DO BOT: ENCONTRAR OU CRIAR
  // ---
  async findOrCreate(createContactDto: CreateContactDto) {
    const { waId, tenantId, name } = createContactDto;

    // 1. Tenta encontrar um contato com o mesmo waId E tenantId
    const existingContact = await this.prisma.contact.findFirst({
      where: {
        waId: waId,
        tenantId: tenantId,
      },
    });

    // 2. Se encontrar, retorna o contato que já existe
    if (existingContact) {
      return existingContact;
    }

    // 3. Se não encontrar, CRIA o novo contato
    return this.prisma.contact.create({
      data: {
        waId,
        name,
        // Conecta o contato ao Tenant
        tenant: {
          connect: { id: tenantId },
        },
      },
    });
  }

  // ---
  // BUSCAR TODOS (Modificado para filtrar por Tenant)
  // ---
  async findAllByTenant(tenantId: string) {
    if (!tenantId) {
      return []; // Ou lançar um erro, se preferir
    }
    return this.prisma.contact.findMany({
      where: {
        tenantId: tenantId,
      },
    });
  }

  // ---
  // MÉTODOS CRUD PADRÃO
  // ---

  async findOne(id: string) {
    const contact = await this.prisma.contact.findUnique({
      where: { id },
    });

    if (!contact) {
      throw new NotFoundException(`Contato com ID "${id}" não encontrado`);
    }
    return contact;
  }

  update(id: string, updateContactDto: UpdateContactDto) {
    // Nota: O DTO de update não foi definido, mas a lógica é esta
    return this.prisma.contact.update({
      where: { id },
      data: updateContactDto,
    });
  }

  remove(id: string) {
    return this.prisma.contact.delete({
      where: { id },
    });
  }
}