// backend/src/email/email.service.ts
import { Injectable, OnModuleInit } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService implements OnModuleInit {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      //authMethod: 'LOGIN', 
      tls: {
        rejectUnauthorized: false,
      },
    });

  }

  /**
   * Executa automaticamente quando o módulo sobe
   * Ideal para detectar erro de credencial na inicialização
   */
  async onModuleInit() {
    // Verifica a conexão com o servidor SMTP do Umbler
   try {
      await this.transporter.verify();
      // console.log('✅ Conexão SMTP com o provedor estabelecida com sucesso!');
    } catch (error) {
      console.error('❌ SMTP ERROR - Falha ao conectar no provedor:', error);
    }
  }

  async sendWelcomeEmail(email: string, name: string, password: string) {
   // Puxa do .env. Se a variável não existir lá, ele usa a string da direita como segurança.
    const loginUrl = process.env.LOGIN_URL || "https://superfacilitachat.com/login";
    const appUrl = process.env.APP_URL || "https://superfacilitachat.com/app";

    const html = `
      <div style="background-color: #0F172A; font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #F8FAFC; border-radius: 16px;">
        
        <div style="text-align: center; margin-bottom: 30px;">
          <img src="https://superfacilitachat.com/logo.png" alt="Super Facilita Chat" style="width: 80px; height: auto; margin-bottom: 10px;">
          <h1 style="color: #FFFFFF; font-size: 20px; font-weight: 800; margin: 0; letter-spacing: -0.5px; text-transform: uppercase;">
            Super <span style="color: #F97316;">Facilita</span> Chat
          </h1>
        </div>

        <div style="background-color: #1E293B; padding: 30px; border-radius: 12px; border: 1px solid #334155;">
          <h2 style="color: #FFFFFF; font-size: 24px; margin-top: 0;">Olá, ${name.split(' ')[0]}! 🚀</h2>
          <p style="color: #94A3B8; line-height: 1.6;">Seu acesso à plataforma definitiva de automação de WhatsApp foi liberado. Estamos felizes em ter você conosco!</p>
          
          <div style="background-color: #0F172A; padding: 20px; border-radius: 8px; margin: 25px 0; border: 1px solid #F97316/20;">
            <p style="margin: 0 0 10px 0; font-size: 14px; color: #94A3B8;">Suas credenciais de acesso:</p>
            <p style="margin: 5px 0; font-size: 16px;"><strong>📧 E-mail:</strong> <span style="color: #F97316;">${email}</span></p>
            <p style="margin: 5px 0; font-size: 16px;"><strong>🔑 Senha:</strong> <span style="color: #F97316;">${password}</span></p>
          </div>

          <div style="text-align: center; margin-top: 30px;">
            <a href="${loginUrl}" style="background-color: #F97316; color: #0F172A; padding: 14px 28px; text-decoration: none; border-radius: 10px; font-weight: 900; display: inline-block; transition: all 0.3s shadow: 0 4px 15px rgba(249, 115, 22, 0.3);">
              ACESSAR PAINEL DESKTOP
            </a>
            <div style="margin-top: 15px;">
              <a href="${appUrl}" style="color: #F97316; text-decoration: none; font-size: 14px; font-weight: 700;">
                📲 Baixar App para Celular
              </a>
            </div>
          </div>
        </div>

        <p style="font-size: 12px; color: #64748B; margin-top: 30px; text-align: center; line-height: 1.5;">
          <strong>Dica:</strong> Recomendamos alterar sua senha no primeiro acesso para garantir sua segurança.<br>
          © 2026 Super Facilita Chat - Tecnologia em Atendimento.
        </p>
      </div>
    `;
    
    try {
      // Envia o email usando o transporter do Nodemailer
      await this.transporter.sendMail({
        from: `"Super Facilita Chat" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: '🚀 Seu Acesso Chegou! - Bem-vindo ao Super Facilita Chat',
        html: html,
      });
      //console.log(`✅ Email enviado com sucesso para ${email}`);
    } catch (error) {
      console.error('❌ Erro ao enviar email:', error);
    }
  }
  // Método para enviar email de recuperação de senha
  async sendPasswordResetEmail(email: string, name: string, resetLink: string) {
    const html = `
      <div style="background-color: #0F172A; font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #F8FAFC; border-radius: 16px;">
        
        <div style="text-align: center; margin-bottom: 30px;">
          <img src="https://superfacilitachat.com/logo.png" alt="Super Facilita Chat" style="width: 80px; height: auto; margin-bottom: 10px;">
          <h1 style="color: #FFFFFF; font-size: 20px; font-weight: 800; margin: 0; letter-spacing: -0.5px; text-transform: uppercase;">
            Super <span style="color: #F97316;">Facilita</span> Chat
          </h1>
        </div>

        <div style="background-color: #1E293B; padding: 30px; border-radius: 12px; border: 1px solid #334155;">
          <h2 style="color: #FFFFFF; font-size: 24px; margin-top: 0;">Olá, ${name.split(' ')[0]}! 🔒</h2>
          <p style="color: #94A3B8; line-height: 1.6; font-size: 16px;">Recebemos uma solicitação para redefinir a senha da sua conta no <strong>Super Facilita Chat</strong>.</p>
          
          <p style="color: #94A3B8; line-height: 1.6; font-size: 16px;">Se foi você quem fez a solicitação, clique no botão abaixo para criar uma nova senha com segurança:</p>

          <div style="text-align: center; margin: 35px 0;">
            <a href="${resetLink}" style="background-color: #F97316; color: #0F172A; padding: 14px 28px; text-decoration: none; border-radius: 10px; font-weight: 900; display: inline-block; transition: all 0.3s; box-shadow: 0 4px 15px rgba(249, 115, 22, 0.3);">
              CRIAR NOVA SENHA
            </a>
          </div>

          <div style="background-color: #0F172A; padding: 15px; border-radius: 8px; border-left: 4px solid #F97316;">
            <p style="margin: 0; font-size: 13px; color: #94A3B8; line-height: 1.5;">
              <strong>Importante:</strong> Este link é temporário e <span style="color: #F8FAFC;">expira em 1 hora</span>. 
              Se você não solicitou essa alteração, por favor, ignore este e-mail. Nenhuma mudança será feita na sua conta.
            </p>
          </div>

        </div>

        <p style="font-size: 12px; color: #64748B; margin-top: 30px; text-align: center; line-height: 1.5;">
          © 2026 Super Facilita Chat - Tecnologia em Atendimento.
        </p>
      </div>
    `;

    try {
      // Envia o email usando o transporter do Nodemailer
      await this.transporter.sendMail({
        from: `"Super Facilita Suporte" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: '🔒 Redefinição de Senha - Super Facilita Chat',
        html: html,
      });
      //console.log(`✅ Email de recuperação enviado com sucesso para ${email}`);
    } catch (error) {
      console.error('❌ Erro ao enviar email de recuperação:', error);
    }
  }
}