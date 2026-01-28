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

@UseGuards(AuthGuard('jwt'))
@Controller('bot-actions') 
export class BotActionsController {
  
  constructor(private readonly botActionsService: BotActionsService) { }

  // =======================================================
  // ROTA DE STATUS DE PAGAMENTO 
  // =======================================================
  @Get('payment-status') 
  async getMyStatus(@Request() req) {
    

    // 2. Tenta pegar o ID de várias formas comuns do NestJS
    const userId = req.user?.sub || req.user?.userId || req.user?.id;

    if (!userId) {
      
      throw new UnauthorizedException('User ID not found in token');
    }

    // 3. Passa o ID garantido para o service
    return this.botActionsService.getTenantStatus(userId);
  }
  // =======================================================

  @Post(':id/read')
  async markAsRead(@Param('id') contactId: string) {
    return this.botActionsService.markMessagesAsRead(contactId);
  }

  @Get('contacts')
  findAll(@Req() req) {
    const tenantId = req.user.tenantId; 
    return this.botActionsService.findAllContacts(tenantId);
  }

  @Post(':contactId/message')
  sendMessage(
    @Param('contactId') contactId: string,
    @Body() sendMessageDto: SendMessageDto,
  ) {
    return this.botActionsService.sendMessageFromHuman(contactId, sendMessageDto);
  }

  @Post(':contactId/status')
  toggleBotStatus(
    @Param('contactId') contactId: string,
    @Body() toggleStatusDto: ToggleStatusDto,
  ) {
    return this.botActionsService.toggleBotStatus(contactId, toggleStatusDto);
  }

  @Post(':contactId/tags')
  updateTags(
    @Param('contactId') contactId: string,
    @Body() updateTagDto: UpdateTagDto,
  ) {
    return this.botActionsService.handleTagUpdate(contactId, updateTagDto);
  }

  @Post(':contactId/media')
  @UseInterceptors(FileInterceptor('file')) 
  sendMedia(
    @Param('contactId') contactId: string,
    @UploadedFile() file: Express.Multer.File, 
  ) {
    return this.botActionsService.sendMediaFromHuman(contactId, file, '');
  }

  @Get(':contactId/info')
  getContactInfo(@Param('contactId') contactId: string) {
    return this.botActionsService.getContactInfo(contactId);
  }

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
}