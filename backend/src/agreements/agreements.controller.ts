import { Controller, Post, Get, Body, UseGuards, Ip, Headers } from '@nestjs/common';
import { AgreementsService } from './agreements.service';
import { AcceptAgreementDto } from './dto/accept-agreement.dto';

import { AuthGuard } from '@nestjs/passport';
import type { AuthUser } from 'src/auth/interfaces/auth-user.interface';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

@Controller('agreements')
@UseGuards(AuthGuard('jwt'))
export class AgreementsController {
  constructor(private readonly agreementsService: AgreementsService) {}

  @Post('accept')
  async accept(
    @Body() dto: AcceptAgreementDto,
    @CurrentUser() user: AuthUser, // IMPORTANTE: O JwtStrategy devolve userId (e não apenas id)
    @Ip() ip: string,
    @Headers('user-agent') userAgent: string, // Pega o User Agent do cliente
    @Headers('x-forwarded-for') forwardedIp?: string, // Pega o IP real se você usar Cloudflare ou Nginx no futuro
  ) {
    // Garante que pega o IP correto
    const realIp = forwardedIp || ip || 'IP_NAO_IDENTIFICADO';

    return this.agreementsService.saveAcceptance(
      user.userId,   // IMPORTANTE: Seu JwtStrategy devolve userId (e não apenas id)
      user.tenantId,
      dto,
      realIp,
      userAgent || 'DESCONHECIDO',
    );
  }

  @Get('status')
  async checkStatus(@CurrentUser() user: AuthUser) {
    return this.agreementsService.checkAcceptanceStatus(user.userId);
  }
}