import { Module } from '@nestjs/common';
import { CampaignService } from './campaign.service';
import { CampaignController } from './campaign.controller';
import { HttpModule } from '@nestjs/axios';
import { PrismaService } from 'src/prisma/prisma.service';
import { WhatsappService } from 'src/utils/whatsapp/whatsapp.service';
import { StorageService } from 'src/utils/storage/storage.service';
import { ConfigModule, ConfigService } from '@nestjs/config'; 
import { BullModule } from '@nestjs/bullmq';
import { CampaignProcessor } from './campaign.processor';
import { CampaignGateway } from './campaign.gateway';
import { EventsModule } from 'src/events/events.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'campaign-queue', // Nome deve ser igual ao do Processor
    }),
    HttpModule,
    ConfigModule, 
    EventsModule, 
  ],
  controllers: [CampaignController],
  providers: [
    CampaignService, 
    PrismaService, 
    WhatsappService, 
    StorageService,
    ConfigService, 
    CampaignProcessor,
    CampaignGateway,
  ],
})
export class CampaignModule {}