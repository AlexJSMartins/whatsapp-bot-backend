import { Module } from '@nestjs/common';
import { PrintersService } from './printers.service';
import { PrintersController } from './printers.controller';
import { JwtModule } from '@nestjs/jwt';
import { HttpModule } from '@nestjs/axios';
import { PrismaModule } from '../prisma/prisma.module'; 

@Module({
  imports: [
    HttpModule,
    PrismaModule, // Necessário para consultar a tabela Tenant
    JwtModule.register({
      secret: process.env.JWT_SECRET, // O Gateway PRECISA ter esse mesmo secret
      // NOTA: Não colocamos 'expiresIn' aqui! O token do executável dura para sempre.
    }),
  ],
  controllers: [PrintersController],
  providers: [PrintersService],
  exports: [PrintersService],
})
export class PrintersModule {}