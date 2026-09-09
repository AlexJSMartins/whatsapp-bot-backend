import { Module } from '@nestjs/common';
import { StorageService } from './storage/storage.service';
import { GeminiService } from './gemini/gemini.service';
import { WhatsappService } from './whatsapp/whatsapp.service';
import { ConfigModule } from '@nestjs/config';
import { EventsGateway } from 'src/events/events.gateway';
import { EventsModule } from 'src/events/events.module';
import { UtilsController } from './utils.controller';
import { CleanupService } from './cleanup/cleanup.service';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [ConfigModule, EventsModule, PrismaModule],
  controllers: [UtilsController],
  providers: [StorageService, GeminiService, WhatsappService, CleanupService],
  exports: [StorageService, GeminiService, WhatsappService, CleanupService],
})
export class UtilsModule {}
