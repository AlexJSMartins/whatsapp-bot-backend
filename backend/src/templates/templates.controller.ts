import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  UseGuards, 
  Req 
} from '@nestjs/common';
import { TemplatesService } from './templates.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { AuthGuard } from '@nestjs/passport';
import { TemplateStatus } from '@prisma/client';

@UseGuards(AuthGuard('jwt')) // Protege todas as rotas (Exige Login)
@Controller('templates')
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  // 1. Criar Rascunho (DRAFT)
  @Post()
  create(@Req() req, @Body() createTemplateDto: CreateTemplateDto) {
    // O tenantId vem do usuário logado (extraído pelo JWT Guard)
    const tenantId = req.user.tenantId; 
    return this.templatesService.create(tenantId, createTemplateDto);
  }

  // 2. Listar Todos
  @Get()
  findAll(@Req() req) {
    return this.templatesService.findAll(req.user.tenantId);
  }

  // 3. Buscar Um
  @Get(':id')
  findOne(@Req() req, @Param('id') id: string) {
    return this.templatesService.findOne(req.user.tenantId, id);
  }

  // 4. Enviar para Aprovação da Meta
  // Rota: POST /templates/:id/submit
  @Post(':id/submit')
  submitToMeta(@Req() req, @Param('id') id: string) {
    return this.templatesService.submitToMeta(req.user.tenantId, id);
  }

  // 5. Sincronizar Status Manualmente (Útil se o webhook falhar)
  // Rota: POST /templates/:id/sync
 @Post(':id/sync')
syncStatus(@Req() req, @Param('id') id: string) {
  return this.templatesService.syncStatusFromMeta(
    req.user.tenantId,
    id
  );
}


  // 6. Deletar (Local e Meta)
  @Delete(':id')
  remove(@Req() req, @Param('id') id: string) {
    return this.templatesService.remove(req.user.tenantId, id);
  }
}