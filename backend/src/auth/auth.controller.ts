// backend/src/auth/auth.controller.ts
import { Controller, Post, Body, UseGuards, Request, Get, Headers, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignUpDto } from './dto/signup.dto';
import { AuthGuard } from '@nestjs/passport';
import { LoginDto } from './dto/login.dto';
import { WhatsappAuthService } from './whatsapp-auth.service';
import { EmailService } from 'src/email/email.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly whatsappAuthService: WhatsappAuthService,
    private readonly emailService: EmailService
  ) {}

  // ---
  // ROTA DE CADASTRO (PÚBLICA)
  // ---
  @Post('signup')
  async signup(
    @Body() body: any, 
    @Headers('painel-adm') secret: string
  ) {
    if (secret !== process.env.ADMIN_SECRET_KEY) {
      throw new UnauthorizedException('Criação de contas bloqueada. Use o Painel Admin.');
    }

    const newUser = await this.authService.signUp(body);

    try {
      // ⬅️ CHAME DIRETAMENTE o EmailService
      await this.emailService.sendWelcomeEmail(body.email, body.name, body.password);
    } catch (e) {
      console.error('Usuário criado, mas erro ao enviar email:', e.message);
    }

    return newUser;
  }
  // ---
  // ROTA DE LOGIN (PÚBLICA)
  // ---
  @UseGuards(AuthGuard('local'))
  @Post('login')
  async login(@Request() req, @Body() loginDto: LoginDto) {
    return this.authService.login(req.user); 
  }

  // ---
  // ROTA DE PERFIL (PROTEGIDA)
  // ---
  @UseGuards(AuthGuard('jwt'))
  @Get('profile')
  getProfile(@Request() req) {
    return req.user;
  }

  // ---
  // CONEXÃO COM WHATSAPP (A CORREÇÃO ESTÁ AQUI)
  // ---
  @UseGuards(AuthGuard('jwt')) 
  @Post('whatsapp/callback')
  async connectWhatsapp(@Body() body: any, @Request() req) {
    
    // Log para confirmar que os dados chegaram
    //console.log('📦 [Controller] Payload recebido do Frontend:', body);

    // O Frontend envia: code, redirect_uri, waba_id, phone_id
    // Precisamos repassar EXATAMENTE isso para o serviço
    return this.whatsappAuthService.handleFacebookCallback(
        body.code,
        body.redirect_uri, // ⚠️ Frontend manda com underline
        body.waba_id,      // ⚠️ Repassa o ID da WABA
        body.phone_id,     // ⚠️ Repassa o ID do Telefone
        req.user?.sub || req.user?.id || req.user?.userId // 🔒 E O ID DO USUÁRIO LOGADO
    );
  }
}