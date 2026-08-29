import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { PrintersService } from './printers.service';

import { AuthGuard } from '@nestjs/passport';

@Controller('printers')
@UseGuards(AuthGuard('jwt')) // Garante que só clientes logados no painel chamem isso
export class PrintersController {
  constructor(private readonly printersService: PrintersService) {}

  @Get('device-token')
  getDeviceToken(@Request() req) {
    // Pega o ID da loja/tenant de dentro do token do usuário logado no painel
    const tenantId = req.user.tenantId; 
    
    const token = this.printersService.generateDeviceToken(tenantId);
    
    return {
      success: true,
      deviceToken: token,
      message: "Copie este token e cole no aplicativo Superfacilita Impressora."
    };
  }

  @Post('test-print')
  async testPrint(@Request() req, @Body('setor') setor?: string) {
    const tenantId = req.user.tenantId;
    return await this.printersService.sendTestPrint(tenantId, setor || 'caixa');
  }
}