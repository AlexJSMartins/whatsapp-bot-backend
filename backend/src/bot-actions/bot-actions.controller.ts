// backend/src/bot-actions/bot-actions.controller.ts

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  Request,
  UnauthorizedException,
} from '@nestjs/common';
import { BotActionsService } from './bot-actions.service';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { SendMessageDto } from './dto/send-message.dto';
import { ToggleStatusDto } from './dto/toggle-status.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { ApiKeyGuard } from 'src/auth/guards/api-key.guard';


@Controller('bot-actions')
export class BotActionsController {

  constructor(private readonly botActionsService: BotActionsService) { }

  // =======================================================
  // ROTAS DO PAINEL ADMIN (Protegidas por JWT)
  // =======================================================

  @UseGuards(AuthGuard('jwt'))
  @Get('payment-status')
  async getMyStatus(@Request() req) {
    const userId = req.user?.sub || req.user?.userId || req.user?.id;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in token');
    }
    return this.botActionsService.getTenantStatus(userId);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post(':id/read')
  async markAsRead(@Param('id') contactId: string) {
    return this.botActionsService.markMessagesAsRead(contactId);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('contacts')
  findAll(@Req() req) {
    const tenantId = req.user.tenantId;
    return this.botActionsService.findAllContacts(tenantId);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post(':contactId/message')
  sendMessage(
    @Param('contactId') contactId: string,
    @Body() sendMessageDto: SendMessageDto,
  ) {
    return this.botActionsService.sendMessageFromHuman(contactId, sendMessageDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post(':contactId/status')
  toggleBotStatus(
    @Param('contactId') contactId: string,
    @Body() toggleStatusDto: ToggleStatusDto,
  ) {
    return this.botActionsService.toggleBotStatus(contactId, toggleStatusDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post(':contactId/tags')
  updateTags(
    @Param('contactId') contactId: string,
    @Body() updateTagDto: UpdateTagDto,
  ) {
    return this.botActionsService.handleTagUpdate(contactId, updateTagDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post(':contactId/media')
  @UseInterceptors(FileInterceptor('file'))
  sendMedia(
    @Param('contactId') contactId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.botActionsService.sendMediaFromHuman(contactId, file, '');
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':contactId/info')
  getContactInfo(@Param('contactId') contactId: string) {
    return this.botActionsService.getContactInfo(contactId);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post(':contactId/template')
  sendTemplate(
    @Param('contactId') contactId: string,
    @Body() body: {
      templateName: string;
      language: string;
      variables: string[];
    },
    @Req() req
  ) {
    return this.botActionsService.sendTemplate(
      req.user.tenantId,
      contactId,
      body
    );
  }

  // =======================================================
  // ROTAS EXTERNAS DE INTEGRAÇÃO (Protegidas por ApiKey)
  // =======================================================

  @UseGuards(ApiKeyGuard) // ⬅️ Proteção exclusiva para a API!
  @Post('api/:contactId/message')
  async sendMessageFromApi(
    @Param('contactId') contactId: string,
    @Body() body: { text: string }
  ) {
    // Usamos o mesmo DTO e a mesma função do painel.
    // Assim, todas as travas (24h, pagamentos, etc) continuam funcionando!
    return this.botActionsService.sendMessageFromHuman(contactId, { text: body.text });
  }
}