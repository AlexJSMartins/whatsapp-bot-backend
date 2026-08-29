// backend/src/auth/guards/api-key.guard.ts
import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

// O ApiKeyGuard é um guard que verifica se a requisição possui uma chave de API válida no header 'x-api-key'.
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    
    // O n8n vai enviar a chave neste header
    const apiKey = request.headers['x-api-key'];

    if (!apiKey) {
      throw new UnauthorizedException('Chave de API (x-api-key) não fornecida.');
    }

    // Procura o Tenant que é dono dessa chave
    const tenant = await this.prisma.tenant.findUnique({
      where: { apiKey: apiKey }
    });

    if (!tenant) {
      throw new UnauthorizedException('Chave de API inválida.');
    }

    // Se achou, injeta o tenantId na requisição para o Controller saber quem está pedindo
    request.user = { tenantId: tenant.id };
    
    return true;
  }
}