import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.titan.email', // Host do Titan
      port: Number(process.env.EMAIL_PORT) || 465,        // Porta SSL
      secure: false, // TRUE para porta 465, FALSE para porta 587
      auth: {
        user: process.env.EMAIL_USER, 
        pass: process.env.EMAIL_PASS, 
      },
      // Configurações extras para evitar problemas de certificado em dev
      tls: {
        ciphers: 'SSLv3',
        rejectUnauthorized: false
      }
    });
  }

  async sendWelcomeEmail(email: string, name: string, password: string) {
    const loginUrl = "https://painel-bot-whatsapp.vercel.app/login";

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
        <h2 style="color: #2563EB; text-align: center;">Bem-vindo ao BotAlex! 🚀</h2>
        <p>Olá, <strong>${name}</strong>!</p>
        <p>Seu pagamento foi confirmado e sua conta já está ativa.</p>
        
        <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 5px 0;"><strong>📧 Login:</strong> ${email}</p>
          <p style="margin: 5px 0;"><strong>🔑 Senha Provisória:</strong> ${password}</p>
        </div>

        <p style="text-align: center;">
          <a href="${loginUrl}" style="background-color: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Acessar Painel Agora</a>
        </p>

        <p style="font-size: 12px; color: #666; margin-top: 30px; text-align: center;">
          Recomendamos que você troque sua senha no primeiro acesso.
        </p>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        // ⚠️ ATENÇÃO AQUI: O remetente deve ser o mesmo do EMAIL_USER
        from: `"Equipe BotAlex" <${process.env.EMAIL_USER}>`, 
        to: email,
        subject: '🚀 Seu Acesso Chegou! - BotAlex',
        html: html,
      });
      console.log(`✅ Email enviado com sucesso para ${email} via Titan`);
    } catch (error) {
      console.error('❌ Erro ao enviar email:', error);
    }
  }
}