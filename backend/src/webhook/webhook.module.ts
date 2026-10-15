import { Module } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import { WebhookController } from './webhook.controller';
import { UtilsModule } from 'src/utils/utils.module';
import { PrismaModule } from 'src/prisma/prisma.module';

import { EventsModule } from 'src/events/events.module';
import { BullModule } from '@nestjs/bullmq';
import { AiProcessor } from './ai.processor';
import { NotificationModule } from 'src/notification/notification.module';
import { TypebotModule } from 'src/typebot/typebot.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'ai-queue',
    }),
    UtilsModule,
    PrismaModule,
    EventsModule,
    NotificationModule,
    TypebotModule,
  ],
  controllers: [WebhookController],
  providers: [WebhookService, AiProcessor],
  exports: [WebhookService],
})
export class WebhookModule {}
