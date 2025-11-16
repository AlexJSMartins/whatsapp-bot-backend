import { Module } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import { WebhookController } from './webhook.controller';
import { UtilsModule } from 'src/utils/utils.module';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [UtilsModule, PrismaModule],
  controllers: [WebhookController],
  providers: [WebhookService],
})
export class WebhookModule {}
