import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { ContactService } from './contact.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { AuthGuard } from '@nestjs/passport';


@UseGuards(AuthGuard('jwt'))
@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) { }

  @Post()
  findOrCreate(@Body() createContactDto: CreateContactDto) {
    return this.contactService.findOrCreate(createContactDto);
  }

  @Get()

  findAll(@Request() req) {
    // O JwtStrategy já descodificou o token e colocou em req.user
    const tenantId = req.user.tenantId;

    if (!tenantId) {
      throw new Error("Tenant ID não encontrado no token.");
    }

    return this.contactService.findAllByTenant(tenantId);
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
