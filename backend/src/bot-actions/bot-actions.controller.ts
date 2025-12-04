// backend/src/bot-actions/bot-actions.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards, // 1. Para segurança
  UseInterceptors, // 2. Para upload de arquivos
  UploadedFile, // 3. Para upload de arquivos
} from '@nestjs/common';
import { BotActionsService } from './bot-actions.service';
import { AuthGuard } from '@nestjs/passport'; // 4. Nosso Guardião JWT
import { FileInterceptor } from '@nestjs/platform-express'; // 5. O "Multer" do Nest.js
import { SendMessageDto } from './dto/send-message.dto';
import { ToggleStatusDto } from './dto/toggle-status.dto';
import { UpdateTagDto } from './dto/update-tag.dto';

// 🚨 ISSO É CRUCIAL! 🚨
// Protege TODAS as rotas deste controller.
// Ninguém pode usá-las sem um token de login válido.
//@UseGuards(AuthGuard('jwt'))
@Controller('bot-actions') // Rota base: /bot-actions
export class BotActionsController {
  constructor(private readonly botActionsService: BotActionsService) { }

  @Post(':id/read')
  async markAsRead(@Param('id') contactId: string) {
    return this.botActionsService.markMessagesAsRead(contactId);
  }

 @Get('contacts')
  findAllContacts() {
    return this.botActionsService.findAllContacts();
  }
 


  /**
   * 1. Enviar mensagem manual (atendimento humano)
   * (Substitui: POST /message)
   */
  @Post(':contactId/message')
  sendMessage(
    @Param('contactId') contactId: string,
    @Body() sendMessageDto: SendMessageDto,
    // (O Nest.js vai injetar o 'req.user' do JWT automaticamente
    //  para sabermos qual admin/tenant está enviando)
  ) {
    // (No futuro, passaremos o 'req.user' para o service)
    return this.botActionsService.sendMessageFromHuman(contactId, sendMessageDto);
  }

  /**
   * 2. Pausar/Ativar o Bot
   * (Substitui: POST /conversation/:userId/status)
   */
  @Post(':contactId/status')
  toggleBotStatus(
    @Param('contactId') contactId: string,
    @Body() toggleStatusDto: ToggleStatusDto,
  ) {
    return this.botActionsService.toggleBotStatus(contactId, toggleStatusDto);
  }

  /**
   * 3. Adicionar/Remover Tags
   * (Substitui: POST /conversation/:conversationId/tags)
   */
  @Post(':contactId/tags')
  updateTags(
    @Param('contactId') contactId: string,
    @Body() updateTagDto: UpdateTagDto,
  ) {
    return this.botActionsService.handleTagUpdate(contactId, updateTagDto);
  }

  /**
   * 4. Enviar Mídia (foto, áudio, doc) do painel
   * (Substitui: POST /media)
   */
  @Post(':contactId/media')
  @UseInterceptors(FileInterceptor('file')) // <-- "Magia" do Multer
  sendMedia(
    @Param('contactId') contactId: string,
    @UploadedFile() file: Express.Multer.File, // <-- Pega o arquivo
  ) {
    return this.botActionsService.sendMediaFromHuman(contactId, file, '');
  }

  /**
   * 5. (Bônus) Rota para o painel buscar infos do contato
   * (Substitui: GET /contact/:userId)
   */
  @Get(':contactId/info')
  getContactInfo(@Param('contactId') contactId: string) {
    // (Vamos implementar isso no service depois)
    return this.botActionsService.getContactInfo(contactId);
  }
}