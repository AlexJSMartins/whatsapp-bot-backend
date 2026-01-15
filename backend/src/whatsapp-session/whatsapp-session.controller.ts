// whatsapp-session.controller.ts
import { Controller, Get, UseGuards } from '@nestjs/common';
import { WhatsappSessionService } from './whatsapp-session.service';
import { AuthGuard } from '@nestjs/passport';

// Protege a rota com JWT para ninguém de fora ver os números
@UseGuards(AuthGuard('jwt')) 
@Controller('whatsapp-session')
export class WhatsappSessionController {
  constructor(private readonly whatsappSessionService: WhatsappSessionService) {}

  // Rota: GET /whatsapp-session/available
  @Get('available')
  getAvailable() {
    return this.whatsappSessionService.findAvailable();
  }

  // Rota: GET /whatsapp-session (Lista todas, inclusive as em uso)
  @Get()
  findAll() {
    return this.whatsappSessionService.findAll();
  }
}