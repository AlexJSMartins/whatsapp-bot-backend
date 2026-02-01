import { Module } from '@nestjs/common';
import { TemplatesService } from './templates.service';
import { TemplatesController } from './templates.controller';
import { HttpModule } from '@nestjs/axios'; // <--- Necessário para requests externos
import { PrismaModule } from '../prisma/prisma.module';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';

@Module({
  controllers: [TemplatesController],
  providers: [TemplatesService, WhatsappService],
  imports: [HttpModule, PrismaModule],
})
export class TemplatesModule {}
