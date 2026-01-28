import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { PrismaModule } from './prisma/prisma.module';
import { TenantModule } from './tenant/tenant.module';
import { UserModule } from './user/user.module';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { ContactModule } from './contact/contact.module';
import { MessageModule } from './message/message.module';
import { WebhookModule } from './webhook/webhook.module'; 
import { BotActionsModule } from './bot-actions/bot-actions.module';
import { UtilsModule } from './utils/utils.module';
import { EventsModule } from './events/events.module';
import { ProductModule } from './product/product.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { NotificationModule } from './notification/notification.module';
import { WhatsappSessionModule } from './whatsapp-session/whatsapp-session.module';
import { KiwifyController } from './payment/kiwify.controller';
import { EmailService } from './email/email.service';
import { TemplatesModule } from './templates/templates.module';
import { SaasPlansModule } from './saas-plans/saas-plans.module';
import { CampaignModule } from './campaign/campaign.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    TenantModule,
    UserModule,
    AuthModule,
    ContactModule,
    MessageModule,
    WebhookModule,
    BotActionsModule,
    UtilsModule,
    EventsModule,
    ProductModule,
    DashboardModule,
    NotificationModule,
    WhatsappSessionModule,
    TemplatesModule,
    SaasPlansModule,
    CampaignModule
  ],
  controllers: [AppController, KiwifyController],
  providers: [AppService, PrismaService, EmailService],
})
export class AppModule {}
