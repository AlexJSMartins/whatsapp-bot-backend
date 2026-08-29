import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service'; 

@Injectable()
export class PrintersService {
  constructor(
    private jwtService: JwtService,
    private httpService: HttpService,
    private prisma: PrismaService 
  ) {}

  // ==========================================================
  // 1. GERAÇÃO DO TOKEN DO INSTALÁVEL (Sem data de expiração)
  // ==========================================================
  generateDeviceToken(tenantId: string): string {
    const payload = { 
      sub: 'printer_agent', 
      tenantId: tenantId 
    };
    
    // Assina usando o JWT_SECRET do .env do NestJS
    return this.jwtService.sign(payload);
  }

  // ==========================================================
  // 2. DISPARO DE TESTE PARA O GATEWAY
  // ==========================================================
  async sendTestPrint(tenantId: string, setor: string = 'caixa') {
    // 1. Busca a API Key e o Nome do Tenant no banco de dados
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { apiKey: true, name: true }
    });

    if (!tenant || !tenant.apiKey) {
      throw new NotFoundException('Tenant ou API Key não encontrada no banco de dados.');
    }

    // 2. Pega a URL do Gateway no .env (ou usa localhost localmente)
    const gatewayUrl = process.env.PRINT_GATEWAY_URL || 'http://localhost:4000/webhook/print';

    // 3. Monta um layout bonito e dinâmico de teste
    const payload = {
      setor,
      orderData: {
        empresa: { 
          nome: tenant.name || 'SUPERFACILITA',
          subtitulo: 'SISTEMA DE IMPRESSÃO'
        },
        pedido: "TESTE",
        observacao: "✅ PARABÉNS! Sua impressora está conectada com sucesso à nuvem do Superfacilita!",
        total: 0.00
      }
    };

    // 4. Dispara para o Gateway usando a API Key real
    try {
      await firstValueFrom(
        this.httpService.post(gatewayUrl, payload, {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': tenant.apiKey
          }
        })
      );
      
      return { success: true, message: 'Comando de teste enviado com sucesso!' };
    } catch (error: any) {
      console.error('Erro no Gateway:', error?.response?.data || error.message);
      throw new InternalServerErrorException('Falha ao comunicar com o Gateway de Impressão.');
    }
  }
}