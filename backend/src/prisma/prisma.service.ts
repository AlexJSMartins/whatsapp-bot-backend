import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    super({
      // Exibe erros e avisos no terminal da VPS para facilitar o monitoramento pelo PM2
      log: ['error', 'warn'],
      errorFormat: 'pretty',
    });
  }

  async onModuleInit() {
    // Força a conexão com o banco assim que o NestJS sobe o módulo
    // Isso evita que a primeira requisição do usuário seja lenta por causa do "cold start" do Prisma
    await this.$connect();
  }
}