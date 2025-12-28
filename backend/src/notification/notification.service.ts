import { Injectable, OnModuleInit } from '@nestjs/common';
import * as admin from 'firebase-admin';
import * as path from 'path';
import { PrismaService } from 'src/prisma/prisma.service'; 

@Injectable()
export class NotificationService implements OnModuleInit {
  constructor(private prisma: PrismaService) {}

  onModuleInit() {
    // Inicializa o Firebase apenas se ainda não estiver ativo
    if (!admin.apps.length) {
      const credentialsPath = path.resolve(process.cwd(), 'firebase-credentials.json');
      
      // DICA DE DEBUG: Se der erro, descomente a linha abaixo para ver onde ele está procurando
      // console.log('Procurando credenciais em:', credentialsPath);

      admin.initializeApp({
        credential: admin.credential.cert(credentialsPath),
      });
    }
  }

  // --- Função para salvar o token do celular no banco ---
  async saveToken(userId: string, token: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { fcmToken: token },
    });
  }

  // --- Função para enviar o Push Notification ---
  async sendPushToTenant(tenantId: string, title: string, body: string) {
    try {
      // 1. Busca usuários do tenant que têm token salvo
      const users = await this.prisma.user.findMany({
        where: { 
          tenantId, 
          fcmToken: { not: null } 
        },
      });

      const tokens = users.map(u => u.fcmToken).filter(t => t !== null) as string[];

      if (tokens.length === 0) return;

      // 2. Envia a notificação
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
          type: 'NEW_MESSAGE',
        },
      });
    } catch (error) {
      console.error('Erro ao enviar notificação:', error);
    }
  }
}