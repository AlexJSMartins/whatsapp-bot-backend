import { Module } from '@nestjs/common';
import { CampaignService } from './campaign.service';
import { CampaignController } from './campaign.controller';
import { HttpModule } from '@nestjs/axios';
import { PrismaService } from 'src/prisma/prisma.service';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { StorageService } from 'src/utils/storage/storage.service';
import { ConfigModule, ConfigService } from '@nestjs/config'; 

@Module({
  imports: [
    HttpModule,
    ConfigModule, 
  ],
  controllers: [CampaignController],
  providers: [
    CampaignService, 
    PrismaService, 
    WhatsappService, 
    StorageService,
    ConfigService, 
  ],
})
export class CampaignModule {}