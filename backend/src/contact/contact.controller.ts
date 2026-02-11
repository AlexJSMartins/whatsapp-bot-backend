// src/contact/contact.controller.ts
import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, HttpException, HttpStatus, NotFoundException } from '@nestjs/common';
import { ContactService } from './contact.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { ImportContactsDto } from './dto/import-contacts.dto'; // Importe o novo DTO
import { AuthGuard } from '@nestjs/passport';
import { PrismaService } from '../prisma/prisma.service';

@UseGuards(AuthGuard('jwt'))
@Controller('contact')
export class ContactController {
  constructor(
    private readonly contactService: ContactService,
    private readonly prisma: PrismaService,
  ) { }

  // 1. IMPORTAÇÃO EM MASSA (Nova Rota)
  @Post('import')
  async importBulk(@Request() req, @Body() importContactsDto: ImportContactsDto) {
    const tenantId = req.user.tenantId;
    return this.contactService.importBulk(tenantId, importContactsDto);
  }

  // Adicionar Tag em Massa (Para a criação de lista manual)
  @Post('bulk-tag')
  async bulkTag(
    @Request() req,
    @Body() body: { contactIds: string[]; tag: string },
  ) {
    const tenantId = req.user.tenantId;
    if (!body.contactIds || !body.contactIds.length || !body.tag) {
      throw new HttpException('IDs dos contatos e Tag são obrigatórios', HttpStatus.BAD_REQUEST);
    }
    return this.contactService.addTagToMany(tenantId, body.contactIds, body.tag);
  }

  // 2. BUSCAR TODAS AS LISTAS/TAGS (Útil para o seu menu suspenso de disparos)
  @Get('lists')
  async getContactLists(@Request() req) {
    const tenantId = req.user.tenantId;
    return this.contactService.getUniqueTagsByTenant(tenantId);
  }

  @Post()
  // ---
  // LÓGICA PRINCIPAL DO BOT: ENCONTRAR OU CRIAR
  // ---
  async findOrCreate(createContactDto: CreateContactDto) {
    const { waId, tenantId, name } = createContactDto;
    try {
      const existingContact = await this.prisma.contact.findFirst({
        where: { waId: waId, tenantId: tenantId },
      });

      if (existingContact) {
        return existingContact;
      }

      // 3. Se não encontrar, CRIA o novo contato
      return this.prisma.contact.create({
        data: {
          waId,
          name,
          tenant: { connect: { id: tenantId } },
          tags: [], 
          // ADICIONE ESTA LINHA:
          lastMessageAt: new Date(), // Inicializa com a data de agora para aparecer no topo
        },
      });
    } catch (error: any) {
        // ... (seu tratamento de erro continua igual)
        console.error('Erro ao criar contato:', error);
        if (error.code === 'P2025') throw new NotFoundException('Tenant não existe.');
        if (error.code === 'P2002') throw new Error('Contato duplicado.');
        throw new Error('Erro interno.');
    }
  }

  @Get()
  findAll(@Request() req) {
    const tenantId = req.user.tenantId;
    if (!tenantId) {
      throw new HttpException("Tenant ID não encontrado no token.", HttpStatus.UNAUTHORIZED);
    }
    return this.contactService.findAllByTenant(tenantId);
  }

  // Busca contatos filtrados por uma tag específica (Para a tela de disparos)
  @Get('filter-by-list')
  findByTag(@Request() req, @Body('tag') tag: string) {
    const tenantId = req.user.tenantId;
    return this.contactService.findContactsByTag(tenantId, tag);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.contactService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateContactDto: UpdateContactDto) {
    return this.contactService.update(id, updateContactDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.contactService.remove(id);
  }

  @Patch(':id/tags')
  async updateTags(
    @Param('id') id: string,
    @Body() body: { tag: string; action: 'add' | 'remove' },
  ) {
    if (!body.tag || !body.action) {
      throw new HttpException('Tag e Action são obrigatórios', HttpStatus.BAD_REQUEST);
    }
    return this.contactService.manageTag(id, body.tag, body.action);
  }
}