import { Module } from '@nestjs/common';
import { StorageService } from './storage/storage.service';
import { GeminiService } from './gemini/gemini.service';
import { WhatsappService } from './whatsapp/whatsapp.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule],
  providers: [StorageService, GeminiService, WhatsappService],
  exports: [StorageService, GeminiService, WhatsappService],
})
export class UtilsModule {}
