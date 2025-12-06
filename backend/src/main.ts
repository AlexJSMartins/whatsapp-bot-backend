import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
// Importe se estiver usando Nest com Express por baixo (default)
// import * as passport from 'passport'; 

async function bootstrap() {
  // Use Fastify se estiver usando Express no resto do app
  const app = await NestFactory.create(AppModule);

  // 1. Configuração do CORS (Aceitar requisições do seu frontend/socket/webhook)
  app.enableCors({
    // Adapte este array para incluir a URL final do seu frontend (Vercel/Netlify)
    origin: ['http://localhost:5173', 'https://SEU_DOMINIO_FRONTEND.com'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true, // Permite que o Front-end envie cookies e cabeçalhos de auth
  });

  // 2. Pipes de Validação Global
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, // Remove propriedades que não estão no DTO
    transform: true, // Transforma dados de entrada para os tipos DTO (ex: string para número)
  }));

  // 3. Inicialização de Passport (Se necessário, mas em Guards de Controller já é implícito)
  // Se o seu servidor for Express, você pode forçar a inicialização, mas não é estritamente necessário 
  // para @UseGuards em nível de Controller.

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');

}
bootstrap();