// backend/src/tenant/tenant.service.ts

import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';

import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class TenantService {
  // Injete o PrismaService no construtor
  constructor(private prisma: PrismaService) {}

  // ---
  // A LÓGICA DE CRIAR EMPRESA (Refatorado para Prisma)
  // ---
  create(createTenantDto: CreateTenantDto) {
    // Em vez de 'firestore.collection...', agora usamos o Prisma!
    return this.prisma.tenant.create({
      data: createTenantDto,
    });
  }

  // ---
  // A LÓGICA DE BUSCAR EMPRESAS (Refatorado para Prisma)
  // ---
  findAll() {
    return this.prisma.tenant.findMany();
  }

  // ---
  // ABAIXO ESTÃO OS OUTROS MÉTODOS CRUD 
  // ---

  async findOne(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant com ID "${id}" não encontrado`);
    }
    return tenant;
  }

  update(id: string, updateTenantDto: UpdateTenantDto) {
    return this.prisma.tenant.update({
      where: { id },
      data: updateTenantDto,
    });
  }

  remove(id: string) {
    return this.prisma.tenant.delete({
      where: { id },
    });
  }
}