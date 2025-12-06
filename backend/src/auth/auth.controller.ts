// backend/src/auth/auth.controller.ts
import { Controller, Post, Body, UseGuards, Request, Get } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SignUpDto } from './dto/signup.dto';
import { AuthGuard } from '@nestjs/passport'; // Importe o AuthGuard
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // ---
  // ROTA DE CADASTRO (PÚBLICA)
  // ---
  @Post('signup')
  signUp(@Body() signUpDto: SignUpDto) {
    return this.authService.signUp(signUpDto);
  }

  // ---
  // ROTA DE LOGIN (PÚBLICA, MAS USA O "GUARD" LOCAL)
  // ---
  @UseGuards(AuthGuard('local')) // Ativa a 'LocalStrategy'
  @Post('login')
  async login(@Request() req, @Body() loginDto: LoginDto) {
    // req.user foi injetado pela LocalStrategy
    return this.authService.login(req.user); 
  }

  // ---
  // ROTA DE TESTE (PROTEGIDA POR JWT)
  // ---
  @UseGuards(AuthGuard('jwt')) // Ativa a 'JwtStrategy'
  @Get('profile')
  getProfile(@Request() req) {
    // req.user foi injetado pela JwtStrategy (o payload do token)
    return req.user;
  }
}