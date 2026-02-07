import { Module } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import { WebhookController } from './webhook.controller';
import { UtilsModule } from 'src/utils/utils.module';
import { PrismaModule } from 'src/prisma/prisma.module';

import { EventsModule } from 'src/events/events.module';
import { BullModule } from '@nestjs/bullmq';
import { AiProcessor } from './ai.processor';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'ai-queue',
    }),
    UtilsModule,
    PrismaModule,
    EventsModule,
  ],
  controllers: [WebhookController],
  providers: [WebhookService, AiProcessor],
})
export class WebhookModule {}
