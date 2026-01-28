// src/contact/contact.controller.ts
import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ContactService } from './contact.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { ImportContactsDto } from './dto/import-contacts.dto'; // Importe o novo DTO
import { AuthGuard } from '@nestjs/passport';

@UseGuards(AuthGuard('jwt'))
@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) { }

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
  findOrCreate(@Body() createContactDto: CreateContactDto) {
    return this.contactService.findOrCreate(createContactDto);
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