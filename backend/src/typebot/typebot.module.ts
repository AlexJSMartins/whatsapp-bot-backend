import { Module } from '@nestjs/common';
import { TypebotService } from './typebot.service';
import { PrismaModule } from '../prisma/prisma.module';
import { UtilsModule } from '../utils/utils.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [PrismaModule, UtilsModule, EventsModule],
  providers: [TypebotService],
  exports: [TypebotService],
})
export class TypebotModule {}