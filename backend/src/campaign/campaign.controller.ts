// backend/src/campaign/campaign.controller.ts
import { 
  Controller, 
  Post, 
  Body, 
  UseGuards, 
  Request, 
  HttpException, 
  HttpStatus, 
  UseInterceptors, 
  UploadedFile, 
  Get,
  Param
} from '@nestjs/common';
import { CampaignService } from './campaign.service';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express'; // Garante tipagem do Multer

@UseGuards(AuthGuard('jwt'))
@Controller('campaign')
export class CampaignController {
  constructor(private readonly campaignService: CampaignService) {}
// Rota de teste para injetar mensagens e simular estresse
  @Get('test-stress/:tenantId')
async stressTest(@Param('tenantId') tenantId: string) {
  return this.campaignService.injectTestMessages(tenantId);
}

  @Post('send')
  @UseInterceptors(FileInterceptor('file')) 
  async sendCampaign(
    @Request() req, 
    // Atualizamos a definição do Body para aceitar os JSONs stringificados
    @Body() body: { 
        listName: string; 
        templateId?: string; 
        message?: string; 
        variables?: string;      // Novo: Variáveis do template {"body":..., "buttons":...}
        customButtons?: string;  // Novo: Botões de texto livre
        headerText?: string;
    },
    @UploadedFile() file?: Express.Multer.File 
  ) {
    const tenantId = req.user.tenantId;

    // 1. Validação de Lista
    if (!body.listName) {
      throw new HttpException('Nome da lista é obrigatório', HttpStatus.BAD_REQUEST);
    }

    // 2. Validação de Conteúdo
    if (!body.templateId && !body.message) {
      throw new HttpException('Selecione um template ou escreva uma mensagem', HttpStatus.BAD_REQUEST);
    }

    // 3. Encaminha TUDO para o Service (incluindo os novos campos)
    return this.campaignService.sendBulkMessage(
      tenantId,
      body.listName,
      body.templateId,
      body.message,
      file,
      body.variables,      
      body.customButtons ,  
      undefined, // Passa undefined para backward compatibility
      body.headerText  // Passa o headerText
    );
  }

  
}