// backend/src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UserModule } from 'src/user/user.module'; 
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { WhatsappSessionModule } from 'src/whatsapp-session/whatsapp-session.module';
import { WhatsappAuthService } from './whatsapp-auth.service';
import { EmailModule } from 'src/email/email.module';

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    UserModule, //  Adicionamos o UserModule (para usar o UserService)
    ConfigModule, //  Adicionamos o ConfigModule (para ler o JWT_SECRET)
    WhatsappSessionModule,
    EmailModule, //  Adicionamos o EmailModule (para usar o EmailService)

    //  Configuração do JWT
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'), // Lê o segredo do .env
        signOptions: { expiresIn: '7d' }, // Token expira em 7 dias
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService, 
    LocalStrategy, 
    JwtStrategy,
    WhatsappAuthService,
  ], //  Adicionar as "Estratégias" aqui.
  exports: [AuthService],
})
export class AuthModule {}