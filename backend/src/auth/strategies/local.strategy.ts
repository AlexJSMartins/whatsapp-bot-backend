// src/auth/strategies/local.strategy.ts
import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { LoginDto } from '../dto/login.dto';

// O LocalStrategy é usado para autenticar usuários usando email e senha.
@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    // Diz ao Passport para usar 'email' como o campo de usuário
    super({ usernameField: 'email' });
  }

  async validate(email: string, password: string): Promise<any> {
    // Passa o email e senha para o nosso serviço de validação
    const user = await this.authService.validateUser({ email, password });
    if (!user) {
      throw new UnauthorizedException('Email ou senha inválidos');
    }
    return user;
  }
}