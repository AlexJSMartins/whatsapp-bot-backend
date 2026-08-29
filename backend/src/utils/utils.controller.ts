// backend/src/utils/utils.controller.ts
import { 
  Controller, 
  Post, 
  UseInterceptors, 
  UploadedFile, 
  UseGuards, 
  BadRequestException 
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { StorageService } from './storage/storage.service';


@Controller('utils') // Define o prefixo da rota como /utils
@UseGuards(AuthGuard('jwt')) // Protege a rota (precisa de token)
export class UtilsController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload') // Define o final da rota como /upload
  @UseInterceptors(FileInterceptor('file')) // Intercepta o arquivo enviado no campo 'file'
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo enviado.');
    }

    // Chama seu serviço existente que sobe para o Cloudflare R2 e retorna a URL pública
    const publicUrl = await this.storageService.uploadFile(file);

    // Retorna no formato que o Front-end espera: { url: '...' }
    return { url: publicUrl };
  }
}