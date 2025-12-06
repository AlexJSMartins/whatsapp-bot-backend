// backend/src/contact/contact.service.ts
import { Injectable, NotFoundException, HttpException, HttpStatus  } from '@nestjs/common';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { PrismaService } from 'src/prisma/prisma.service';



@Injectable()
export class ContactService {
  constructor(private prisma: PrismaService) { }

  // ---
  // LÓGICA PRINCIPAL DO BOT: ENCONTRAR OU CRIAR
  // ---
  async findOrCreate(createContactDto: CreateContactDto) {
    const { waId, tenantId, name } = createContactDto;
    try {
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
    } catch (error: any) {
      console.error('Erro ao criar contato:', error);

      // Erro Prisma P2025 → Tenant não existe
      if (error.code === 'P2025') {
        throw new NotFoundException('O Tenant informado não existe.');
      }

      // Erro Prisma Unique
      if (error.code === 'P2002') {
        throw new Error('Já existe um contato com esse número neste tenant.');
      }

      throw new Error('Erro interno ao criar contato.');
    }
  }

  // ---
  // BUSCAR TODOS (Modificado para filtrar por Tenant)
  // ---
  findAllByTenant(tenantId: string) {
    return this.prisma.contact.findMany({
      where: { tenantId },
      include: {
        // Inclui a contagem de mensagens NÃO LIDAS
        _count: {
          select: { 
            messages: { 
              where: { 
                role: 'USER',       // Apenas mensagens do cliente
                status: { not: 'read' } // Que não foram lidas
              } 
            } 
          }
        }
      },
      orderBy: {
        lastMessageAt: 'desc', // Ordena pelos mais recentes
      },
    });
  }

  // ---
  // MÉTODOS CRUD PADRÃO
  // ---

  async findOne(id: string) {
  return this.prisma.contact.findUnique({
    where: { id },
    include: { 
      // ISSO É O QUE FALTA: Pedir para o banco trazer as mensagens junto
      messages: {
        orderBy: { timestamp: 'asc' } // Ordena da mais antiga para a mais recente
      },
      // Se você tiver tags, pode incluir também:
      // tags: true 
    }, 
  });
}

  update(id: string, updateContactDto: UpdateContactDto) {
    // Nota: O DTO de update não foi definido, mas a lógica é esta
    return this.prisma.contact.update({
      where: { id },
      data: updateContactDto,
    });
  }

  async remove(id: string) {
    try {
      // 1. Verifica se o contato existe
      const contact = await this.prisma.contact.findUnique({
        where: { id },
      });

      if (!contact) {
        throw new NotFoundException('Contato não encontrado.');
      }

      // 2. Deleta TODAS as mensagens vinculadas a este contato PRIMEIRO
      // Isso evita o erro de chave estrangeira e simula o "cascade delete"
      await this.prisma.message.deleteMany({
        where: { contactId: id },
      });

      // 3. Agora pode excluir o contato com segurança
      return await this.prisma.contact.delete({
        where: { id },
      });
    } catch (error: any) {
      console.error('Erro ao excluir contato:', error);

      // Tratamento de erros conhecidos
      if (error instanceof HttpException) {
        throw error; // reenvia a mesma exception correta para o front
      }

      // Erro do Prisma quando não encontra o ID
      if (error.code === 'P2025') {
        throw new NotFoundException('Contato não encontrado.');
      }

      // 4. ERRO GERAL  apenas para casos inesperados
      throw new HttpException(
        'Erro interno ao excluir contato.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}