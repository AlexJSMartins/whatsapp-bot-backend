import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  // --- CRIAR PRODUTO ---
  // Agora recebe o tenantId separadamente para garantir a posse
  async create(createProductDto: CreateProductDto, tenantId: string) {
    // Removemos tenantId do DTO se vier, para usar o do argumento seguro
    const { tenantId: _, ...data } = createProductDto;

    return this.prisma.product.create({
      data: {
        ...data,
        // Cast para 'any' necessário pois Prisma espera InputJsonValue
        salesFunnel: data.salesFunnel as any, 
        triggeredFunnels: data.triggeredFunnels as any,
        tenant: {
          connect: { id: tenantId },
        },
      },
    });
  }

  // --- LISTAR PRODUTOS (Seguro) ---
  // Filtra estritamente pelo tenantId do usuário logado
  findAll(tenantId: string) {
    return this.prisma.product.findMany({
      where: { 
        tenantId: tenantId 
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
  }

  // --- BUSCAR UM ---
  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });
    
    if (!product) {
        throw new NotFoundException(`Produto ${id} não encontrado`);
    }
    
    return product;
  }

  // --- ATUALIZAR ---
  async update(id: string, updateProductDto: UpdateProductDto) {
    // Garante que não tentem mudar o dono do produto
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

  // --- REMOVER ---
  remove(id: string) {
    return this.prisma.product.delete({
      where: { id },
    });
  }
}