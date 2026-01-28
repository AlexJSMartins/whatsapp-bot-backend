// backend/src/campaign/campaign.controller.ts
import { Controller, Post, Body, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { CampaignService } from './campaign.service';
import { AuthGuard } from '@nestjs/passport';

@UseGuards(AuthGuard('jwt'))
@Controller('campaign')
export class CampaignController {
  constructor(private readonly campaignService: CampaignService) {}

  @Post('send')
  async sendCampaign(@Request() req, @Body() body: { listName: string; templateId?: string; message?: string }) {
    const tenantId = req.user.tenantId;

    if (!body.listName) {
      throw new HttpException('Nome da lista é obrigatório', HttpStatus.BAD_REQUEST);
    }

    // Validação: precisa de UM OU OUTRO
    if (!body.templateId && !body.message) {
      throw new HttpException('Selecione um template ou escreva uma mensagem', HttpStatus.BAD_REQUEST);
    }

    return this.campaignService.sendBulkMessage(
      tenantId,
      body.listName,
      body.templateId, // Agora o Service vai aceitar que isso seja undefined
      body.message     // Esse também
    );
  }
}