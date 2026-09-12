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
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 50 * 1024 * 1024 } // ⬅️ Aumenta o limite interno do NestJS para 50MB
  }))
  async create(
    @Req() req, 
    @Body('name') name: string,
    @Body('category') category: string,
    @Body('language') language: string,
    @Body('components') componentsString: string,
    @UploadedFile() file?: Express.Multer.File
  ) {
    const tenantId = req.user.tenantId; 

    if (!name || !componentsString) {
      throw new BadRequestException('Nome e componentes são obrigatórios.');
    }

    // Como os dados vêm via FormData, extraímos do formato String para Array
    let parsedComponents: any[] = [];
    try {
      parsedComponents = JSON.parse(componentsString);
    } catch (e) {
      throw new BadRequestException('O formato de components é inválido.');
    }

    // Se o usuário anexou mídia, faz upload e salva a URL no componente HEADER
    if (file) {
      const publicUrl = await this.storageService.uploadFile(file);
      const header = parsedComponents.find((c: any) => c.type === 'HEADER');
      
      if (header && ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(header.format)) {
        header.exampleMediaUrl = publicUrl; // Guarda a URL real
      }
    }

    const createTemplateDto = {
      name: name,
      category: category,
      language: language,
      components: parsedComponents,
    };

    // Usamos 'as any' para contornar a validação estrita do DTO na passagem de parâmetros
    return this.templatesService.create(tenantId, createTemplateDto as any);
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