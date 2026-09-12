import { 
  Controller, Get, Post, Body, Param, Delete, 
  UseGuards, Req, UseInterceptors, UploadedFile, BadRequestException
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { TemplatesService } from './templates.service';
import { AuthGuard } from '@nestjs/passport';
import { StorageService } from 'src/utils/storage/storage.service';

@UseGuards(AuthGuard('jwt'))
@Controller('templates')
export class TemplatesController {
  constructor(
    private readonly templatesService: TemplatesService,
    private readonly storageService: StorageService
  ) {}

  // 1. Criar Rascunho com suporte a upload de arquivo (Bypass no DTO)
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 50 * 1024 * 1024 } }))
  async create(
    @Req() req, 
    @Body() body: any, // Usamos 'any' para evitar que o ValidationPipe bloqueie o FormData
    @UploadedFile() file?: Express.Multer.File
  ) {
    const tenantId = req.user.tenantId; 

    if (!body.name || !body.components) {
      throw new BadRequestException('Nome e componentes são obrigatórios.');
    }

    // Como os dados vêm via FormData (String), fazemos o parse manual para Array
    let parsedComponents: any[] = [];
    try {
      parsedComponents = typeof body.components === 'string' ? JSON.parse(body.components) : body.components;
    } catch (e) {
      throw new BadRequestException('O formato de components é inválido.');
    }

    // Faz upload do arquivo e salva a URL pública no cabeçalho
    if (file) {
      const publicUrl = await this.storageService.uploadFile(file);
      const header = parsedComponents.find((c: any) => c.type === 'HEADER');
      
      if (header && ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(header.format)) {
        header.exampleMediaUrl = publicUrl;
      }
    }

    return this.templatesService.create(tenantId, {
      name: body.name,
      category: body.category,
      language: body.language,
      components: parsedComponents,
    } as any);
  }

  @Get()
  findAll(@Req() req) {
    return this.templatesService.findAll(req.user.tenantId);
  }

  @Get(':id')
  findOne(@Req() req, @Param('id') id: string) {
    return this.templatesService.findOne(req.user.tenantId, id);
  }

  @Post(':id/submit')
  submitToMeta(@Req() req, @Param('id') id: string) {
    return this.templatesService.submitToMeta(req.user.tenantId, id);
  }

  @Post(':id/sync')
  syncStatus(@Req() req, @Param('id') id: string) {
    return this.templatesService.syncStatusFromMeta(req.user.tenantId, id);
  }

  @Delete(':id')
  remove(@Req() req, @Param('id') id: string) {
    return this.templatesService.remove(req.user.tenantId, id);
  }
}