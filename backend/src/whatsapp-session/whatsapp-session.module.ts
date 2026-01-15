import { Module } from '@nestjs/common';
import { WhatsappSessionService } from './whatsapp-session.service';
import { WhatsappSessionController } from './whatsapp-session.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [WhatsappSessionService],
  controllers: [WhatsappSessionController],
  exports: [WhatsappSessionService],
})
export class WhatsappSessionModule {}
