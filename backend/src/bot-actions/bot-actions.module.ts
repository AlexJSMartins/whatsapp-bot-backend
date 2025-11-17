import { Module } from '@nestjs/common';
import { BotActionsService } from './bot-actions.service';
import { BotActionsController } from './bot-actions.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { UtilsModule } from 'src/utils/utils.module';
import { EventsGateway } from 'src/events/events.gateway';


@Module({
  imports: [PrismaModule, UtilsModule, EventsGateway],
  controllers: [BotActionsController],
  providers: [BotActionsService, ],
})
export class BotActionsModule {}
