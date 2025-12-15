import { Module } from '@nestjs/common';
import { StorageService } from './storage/storage.service';
import { GeminiService } from './gemini/gemini.service';
import { WhatsappService } from './whatsapp/whatsapp.service';
import { ConfigModule } from '@nestjs/config';
import { EventsGateway } from 'src/events/events.gateway';
import { EventsModule } from 'src/events/events.module';
import { UtilsController } from './utils.controller';

@Module({
  imports: [ConfigModule, EventsModule ],
  controllers: [UtilsController],
  providers: [StorageService, GeminiService, WhatsappService],
  exports: [StorageService, GeminiService, WhatsappService],
})
export class UtilsModule {}
