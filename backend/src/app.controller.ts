import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { EmailService } from './email/email.service'; // 1. Importe o Service

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly emailService: EmailService // 2. Injete o Service aqui
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // 3. Adicione esta rota
  // Como o Controller é raiz, o caminho aqui define a URL completa após o domínio
  @Get('test/email') 
  async testEmail() {
    const emailDestino = "alexsoares848@gmail.com"; // <--- TROQUE PELO SEU EMAIL PARA TESTAR

    console.log(`Tentando enviar email para ${emailDestino}...`);

    try {
      await this.emailService.sendWelcomeEmail(
        emailDestino, 
        "Usuário Teste", 
        "senha-teste-123"
      );
      return `✅ Email enviado com sucesso para ${emailDestino}! Verifique sua caixa de entrada.`;
    } catch (error) {
      console.error(error);
      return `❌ Erro ao enviar: ${JSON.stringify(error)}`;
    }
  }
}