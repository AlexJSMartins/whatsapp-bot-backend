// src/saas-plans/saas-plans.service.ts
import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';

import { CreateSaasPlanDto } from './dto/create-saas-plan.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateSaasPlanDto } from './dto/update-saas-plan.dto';


@Injectable()
export class SaaSPlansService {
  constructor(private prisma: PrismaService) {}

  // CRIAR
  async create(data: CreateSaasPlanDto) {
    // Verifica duplicidade do ID da Kiwify
    const exists = await this.prisma.saaSPlan.findUnique({
      where: { kiwifyProductId: data.kiwifyProductId }
    });

    if (exists) {
      throw new ConflictException('Já existe um plano com este ID da Kiwify');
    }

    return this.prisma.saaSPlan.create({ data });
  }

  // LISTAR TODOS
  findAll() {
    return this.prisma.saaSPlan.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }

  // BUSCAR UM
  async findOne(id: string) {
    const plan = await this.prisma.saaSPlan.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException('Plano não encontrado');
    return plan;
  }

  // ATUALIZAR
  async update(id: string, data: UpdateSaasPlanDto) {
    await this.findOne(id); // Garante que existe
    return this.prisma.saaSPlan.update({
      where: { id },
      data,
    });
  }

  // DELETAR (Recomendado: Soft Delete via 'active: false', mas aqui faremos delete real)
  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.saaSPlan.delete({ where: { id } });
  }
}