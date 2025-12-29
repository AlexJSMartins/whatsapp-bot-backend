import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { NotificationModule } from 'src/notification/notification.module';
import { PrismaService } from 'src/prisma/prisma.service';



@Module({
  imports: [PrismaModule, NotificationModule],
  controllers: [UserController],
  providers: [UserService, PrismaService],

  exports: [UserService],
})
export class UserModule {}
