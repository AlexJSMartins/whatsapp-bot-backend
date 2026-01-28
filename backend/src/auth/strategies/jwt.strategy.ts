import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/prisma/prisma.service'; // Importe o Prisma

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService // Injete o Prisma
  ) {
    const secret = configService.get<string>('JWT_SECRET');

    if (!secret) {
      throw new Error('JWT_SECRET não está definido no .env!');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: any) {
    // payload = { sub: userId, email: ..., tenantId: ... }

    // 1. Busca o usuário no banco para ver o status ATUAL
    const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: { tenant: true }
    });

    // Se o usuário foi deletado do banco, o token é inválido
    if (!user || !user.tenant) {
        throw new UnauthorizedException('Usuário não encontrado ou sem vínculo.');
    }

    // 2. LÓGICA DE BLOQUEIO (KILL SWITCH)
    const status = user.tenant.status;
    
    if (status === 'CANCELED' || status === 'BANNED') {
        // Isso fará qualquer rota protegida retornar 401
        // O Frontend deve capturar isso e redirecionar para /login
        throw new UnauthorizedException('Conta cancelada. Acesso negado.');
    }

    // Se passou, retorna o usuário para o request
    return {
      userId: user.id,
      sub: user.id, // Mantém compatibilidade
      email: user.email,
      tenantId: user.tenantId,
    };
  }
}