import { 
  Controller, Get, Post, Body, Patch, Param, Delete, 
  UseGuards, Req, UseInterceptors, UploadedFile, BadRequestException
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { TemplatesService } from './templates.service';
import { AuthGuard } from '@nestjs/passport';
import { StorageService } from 'src/utils/storage/storage.service';

@UseGuards(AuthGuard('jwt')) // Protege todas as rotas
@Controller('templates')
export class TemplatesController {
  constructor(
    private readonly templatesService: TemplatesService,
    private readonly storageService: StorageService // Injetando o Storage
  ) {}

  // 1. Criar Rascunho (DRAFT) com suporte a arquivo
  @Post()
  @UseInterceptors(FileInterceptor('file')) // Prepara para interceptar o upload
  async create(
    @Req() req, 
    @Body() body: any,
    @UploadedFile() file?: Express.Multer.File
  ) {
    const tenantId = req.user.tenantId; 

    // Como os dados vêm via FormData (multipart), os components chegam como string JSON
    let parsedComponents: any[] = [];
    if (typeof body.components === 'string') {
      try {
        parsedComponents = JSON.parse(body.components);
      } catch (e) {
        throw new BadRequestException('O formato de components é inválido.');
      }
    } else {
      parsedComponents = body.components || [];
    }

    // Se o usuário anexou mídia, faz upload e salva a URL no componente HEADER
    if (file) {
      const publicUrl = await this.storageService.uploadFile(file);
      const header = parsedComponents.find((c: any) => c.type === 'HEADER');
      
      if (header && ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(header.format)) {
        header.exampleMediaUrl = publicUrl; // Propriedade nova para guardar a URL real
      }
    }

    const createTemplateDto = {
      name: body.name,
      category: body.category,
      language: body.language,
      components: parsedComponents,
    };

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
  @Post(':id/submit')
  submitToMeta(@Req() req, @Param('id') id: string) {
    return this.templatesService.submitToMeta(req.user.tenantId, id);
  }

  // 5. Sincronizar Status Manualmente
  @Post(':id/sync')
  syncStatus(@Req() req, @Param('id') id: string) {
    return this.templatesService.syncStatusFromMeta(req.user.tenantId, id);
  }

  // 6. Deletar
  @Delete(':id')
  remove(@Req() req, @Param('id') id: string) {
    return this.templatesService.remove(req.user.tenantId, id);
  }
}