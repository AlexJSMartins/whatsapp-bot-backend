// product.service.ts

import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ProductService {
   constructor(private prisma: PrismaService) {}

  // Criar um novo funil/produto
  async create(createProductDto: CreateProductDto) {
    const { tenantId, ...data } = createProductDto;

    // Converte os arrays de objetos para JSON compatível com Prisma
    // (Embora o Prisma aceite objetos JS diretos se o tipo no schema for Json)
    return this.prisma.product.create({
      data: {
        ...data,
        salesFunnel: data.salesFunnel as any, // Cast para 'any' ou 'InputJsonValue'
        triggeredFunnels: data.triggeredFunnels as any,
        tenant: {
          connect: { id: tenantId },
        },
      },
    });
  }

  // Buscar todos os produtos (pode filtrar por tenant depois)
  findAll() {
    return this.prisma.product.findMany();
  }

  // Buscar todos os produtos DE UM TENANT específico
  findAllByTenant(tenantId: string) {
    return this.prisma.product.findMany({
      where: { tenantId },
    });
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });
    if (!product) throw new NotFoundException(`Produto ${id} não encontrado`);
    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto) {
    // Remove o tenantId do update para evitar mudar o dono do produto acidentalmente
    const { tenantId, ...data } = updateProductDto;

    return this.prisma.product.update({
      where: { id },
      data: {
        ...data,
        salesFunnel: data.salesFunnel as any,
        triggeredFunnels: data.triggeredFunnels as any,
      },
    });
  }

  remove(id: string) {
    return this.prisma.product.delete({
      where: { id },
    });
  }
}