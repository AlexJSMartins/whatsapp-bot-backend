import { Module } from '@nestjs/common';
import { EventsGateway } from './events.gateway';

import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    // 2. Importa o ConfigModule (para o EventsGateway poder usar o ConfigService)
    ConfigModule,

    // 3. Configura o JwtModule (para o EventsGateway poder usar o JwtService)
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'), // Pega a senha do .env
        signOptions: { expiresIn: '7d' },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [EventsGateway],
  exports: [EventsGateway],
})
export class EventsModule {}