import { Injectable, OnModuleInit } from '@nestjs/common';
import * as admin from 'firebase-admin';
import * as path from 'path';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class NotificationService implements OnModuleInit {
  constructor(private prisma: PrismaService) { }

  onModuleInit() {
    // Evita inicializar duas vezes
    if (admin.apps.length) {
      return;
    }

    let credential;

    // 1. Tenta ler da Variável de Ambiente (PRODUÇÃO / RENDER)
    if (process.env.FIREBASE_CREDENTIALS) {
      console.log('Inicializando Firebase via Variável de Ambiente');
      // Converte a string JSON de volta para Objeto
      const serviceAccount = JSON.parse(process.env.FIREBASE_CREDENTIALS);
      credential = admin.credential.cert(serviceAccount);
    }
    // 2. Se não tiver variável, tenta ler o arquivo (LOCALHOST)
    else {
      console.log('Inicializando Firebase via Arquivo Local');
      const credentialsPath = path.resolve(process.cwd(), 'firebase-credentials.json');
      credential = admin.credential.cert(credentialsPath);
    }

    admin.initializeApp({
      credential: credential,
    });
  }

  async saveToken(userId: string, token: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { fcmToken: token },
    });
  }

  async sendPushToTenant(tenantId: string, title: string, body: string, string, dataPayload?: any) {
    try {
      const users = await this.prisma.user.findMany({
        where: {
          tenantId,
          fcmToken: { not: null }
        },
      });

      const tokens = users.map(u => u.fcmToken).filter(t => t !== null) as string[];

      if (tokens.length === 0) return;

      await admin.messaging().sendEachForMulticast({
        tokens: tokens,
        notification: {
          title: title,
          body: body,
        },
        android: {
          priority: 'high',
          notification: {
            channelId: 'high_importance_channel',
            sound: 'default',
          },
        },
        data: {
          click_action: 'FLUTTER_NOTIFICATION_CLICK',
          type: 'CHAT_MESSAGE',

          contactId: dataPayload?.contactId || '', 
          contactName: dataPayload?.contactName || '',
        },
      });
    } catch (error) {
      console.error('Erro ao enviar notificação:', error);
    }
  }
}