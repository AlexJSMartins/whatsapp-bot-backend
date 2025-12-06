import { Module } from '@nestjs/common';
import { BotActionsService } from './bot-actions.service';
import { BotActionsController } from './bot-actions.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { UtilsModule } from 'src/utils/utils.module';
import { EventsGateway } from 'src/events/events.gateway';
import { EventsModule } from 'src/events/events.module';


@Module({
  imports: [PrismaModule, UtilsModule, EventsModule],
  controllers: [BotActionsController],
  providers: [BotActionsService, ],
})
export class BotActionsModule {}
