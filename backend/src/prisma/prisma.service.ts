import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  // Este serviço "herda" tudo do PrismaClient

  // Isso garante que vamos conectar no banco assim que a aplicação iniciar
  async onModuleInit() {
    await this.$connect();
  }
}