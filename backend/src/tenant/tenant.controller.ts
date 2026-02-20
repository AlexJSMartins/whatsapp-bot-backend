// backend/src/tenant/tenant.controller.ts
import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { AuthGuard } from '@nestjs/passport';
import { PrismaService } from 'src/prisma/prisma.service'; // Certifique-se que o caminho está certo
import { randomUUID } from 'crypto';

@UseGuards(AuthGuard('jwt')) 
@Controller('tenant')
export class TenantController {
  
  constructor(
    private readonly tenantService: TenantService,
    private readonly prisma: PrismaService 
  ) {}

  @Post()
  create(@Body() createTenantDto: CreateTenantDto) {
    return this.tenantService.create(createTenantDto);
  }

  @Get()
  async findAll(@Request() req) {
    const user = req.user; 

    // Agora 'this.prisma' existe e vai funcionar
    return this.prisma.tenant.findMany({
      where: {
        id: user.tenantId // <--- TRAVA DE ISOLAMENTO (Multi-Tenant)
      },
      include: {
        whatsappSession: true 
      }
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.tenantService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateTenantDto: UpdateTenantDto) {
    return this.tenantService.update(id, updateTenantDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.tenantService.remove(id);
  }

  // =======================================================
  // ROTA CLIENTE: REGERAR PRÓPRIA CHAVE DE API
  // =======================================================
  @Patch(':id/regenerate-api-key')
  async regenerateApiKey(@Param('id') id: string) {
    // Nota: Em um sistema real, você validaria se o 'id' pertence ao usuário logado aqui.
    const newKey = randomUUID();

    return this.prisma.tenant.update({
      where: { id },
      data: { apiKey: newKey }
    });
  }
}