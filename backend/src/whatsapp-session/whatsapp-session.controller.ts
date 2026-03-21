import { Controller, Get, UseGuards, Req, Patch, Param, Body, BadRequestException, Delete } from '@nestjs/common';
import { WhatsappSessionService } from './whatsapp-session.service';
import { AuthGuard } from '@nestjs/passport';

@UseGuards(AuthGuard('jwt'))
@Controller('whatsapp-session')
export class WhatsappSessionController {
  constructor(private readonly whatsappSessionService: WhatsappSessionService) { }

  // --- ROTA PARA LISTAR SESSÕES DISPONÍVEIS PARA CONEXÃO ---
  @Get('available')
  getAvailable(@Req() req) {
    // 1. Extrai o ID do usuário logado do token JWT
    const userId = req.user?.sub || req.user?.id || req.user?.userId;

    // 2. Passa o ID para o serviço
    return this.whatsappSessionService.findAvailable(userId);
  }

  // --- ROTA PARA LISTAR TODAS AS SESSÕES DO USUÁRIO ---
  @Get()
  findAll(@Req() req) {
    const userId = req.user?.sub || req.user?.id || req.user?.userId;
    return this.whatsappSessionService.findAll(userId);
  }

  // --- ROTA PARA ATUALIZAR O NOME DA SESSÃO ---
  @Patch(':id/name')
  updateName(@Param('id') id: string, @Body('name') name: string, @Req() req) {
    if (!name) throw new BadRequestException('Nome é obrigatório');
    const userId = req.user?.sub || req.user?.id || req.user?.userId;
    return this.whatsappSessionService.updateName(id, userId, name);
  }

  // --- ROTA PARA DELETAR SESSÃO ---
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req) {
    const userId = req.user?.sub || req.user?.id || req.user?.userId;
    return this.whatsappSessionService.deleteSession(id, userId);
  }
}