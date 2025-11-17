import { Module } from '@nestjs/common';
import { StorageService } from './storage/storage.service';
import { GeminiService } from './gemini/gemini.service';
import { WhatsappService } from './whatsapp/whatsapp.service';
import { ConfigModule } from '@nestjs/config';
import { EventsGateway } from 'src/events/events.gateway';

@Module({
  imports: [ConfigModule, ],
  providers: [StorageService, GeminiService, WhatsappService, EventsGateway],
  exports: [StorageService, GeminiService, WhatsappService, EventsGateway],
})
export class UtilsModule {}
