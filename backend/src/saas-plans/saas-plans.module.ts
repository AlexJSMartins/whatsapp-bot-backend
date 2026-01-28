import { Module } from '@nestjs/common';
import { SaaSPlansController } from './saas-plans.controller';
import { SaaSPlansService } from './saas-plans.service';
import { PrismaService } from 'src/prisma/prisma.service';


@Module({
  controllers: [SaaSPlansController],
  providers: [SaaSPlansService, PrismaService],
})
export class SaasPlansModule {}
