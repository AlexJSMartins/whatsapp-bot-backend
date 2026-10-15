import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaService } from './prisma/prisma.service';
import { PrismaModule } from './prisma/prisma.module';
import { TenantModule } from './tenant/tenant.module';
import { UserModule } from './user/user.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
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
import { BullModule } from '@nestjs/bullmq';
import { AdminController } from './admin/admin.controller';
import { EmailModule } from './email/email.module';
import { AgreementsModule } from './agreements/agreements.module';
import { PrintersModule } from './printers/printers.module';
import { AsaasModule } from './asaas/asaas.module';
import { TypebotModule } from './typebot/typebot.module';
import { CheckoutController } from './payment/checkout.controller';
import { CheckoutService } from './payment/checkout.service';
import { AsaasWebhookController } from './payment/asaas-webhook.controller';
import { ScheduleModule } from 'node_modules/@nestjs/schedule/dist';
import { MetaCapiService } from './payment/meta-capi.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Configuração do BullMQ para usar Redis, lendo as variáveis do .env
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          // Ele tenta ler REDIS_HOST do .env. Se não achar, usa '127.0.0.1' por padrão.
          host: configService.get<string>('REDIS_HOST') || '127.0.0.1',
          port: configService.get<number>('REDIS_PORT') || 6379,
        },
      }),
    }),
    // Configuração do ScheduleModule para habilitar tarefas agendadas
    ScheduleModule.forRoot(),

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
    CampaignModule,
    EmailModule,
    AgreementsModule,
    PrintersModule,
    AsaasModule,
    TypebotModule,
  ],
  controllers: [AppController, KiwifyController, AdminController, CheckoutController, AsaasWebhookController],
  providers: [AppService, PrismaService, CheckoutService, MetaCapiService], // Adicione MetaCapiService e EmailService aqui
})
export class AppModule { }
