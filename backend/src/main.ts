// backend/src/main.ts
import 'dotenv/config';

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
// Importe se estiver usando Nest com Express por baixo (default)
// import * as passport from 'passport'; 

async function bootstrap() {
  // Use Fastify se estiver usando Express no resto do app
  const app = await NestFactory.create(AppModule);

  // 1. Pega a URL do arquivo .env
  const frontendUrl = process.env.FRONTEND_URL || '';

  // 2. Cria um array de origens permitidas (separando por vírgula)
  // Isso permite que funcione tanto no Localhost quanto na Vercel ao mesmo tempo
  const allowedOrigins = frontendUrl.split(',').map(url => url.trim());

  console.log('[CORS] Origens permitidas:', allowedOrigins);

  // 3. Configuração do CORS Dinâmica
  app.enableCors({
    origin: allowedOrigins,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // 4. Inicialização de Passport (Se necessário, mas em Guards de Controller já é implícito)

  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));

  const port = process.env.PORT || 3000;
  await app.listen(port, '127.0.0.1');
  console.log(`[Bootstrap] Servidor rodando na porta ${port}`);



}
bootstrap();