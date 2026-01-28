// backend/src/user/user.service.ts

import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from 'src/prisma/prisma.service';

import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  // Defina o custo do "hash" (salt rounds)
  private readonly saltRounds = 10;

  constructor(private prisma: PrismaService) {}

  // ---
  // FUNÇÃO AUXILIAR PARA REMOVER A SENHA DA RESPOSTA
  // ---
  private exclude<User, Key extends keyof User>(
    user: User,
    keys: Key[],
  ): Omit<User, Key> {
    for (const key of keys) {
      delete user[key];
    }
    return user;
  }

  // ---
  // CRIAR USUÁRIO (com Hashing e Relacionamento)
  // ---
  async create(createUserDto: CreateUserDto) {
    //  Separa os dados do DTO
    const { name, email, password, tenantId } = createUserDto;

    //  Criptografa a senha
    const passwordHash = await bcrypt.hash(password, this.saltRounds);

    //  Cria o usuário no banco
    const newUser = await this.prisma.user.create({
      data: {
        name,
        email,
        passwordHash, // Salva a senha criptografada
        //  Conecta o usuário ao Tenant existente
        tenant: {
          connect: {
            id: tenantId,
          },
        },
      },
    });

    // Retorna o usuário criado, MAS SEM a senha
    return this.exclude(newUser, ['passwordHash']);
  }

  // ---
  // BUSCAR TODOS OS USUÁRIOS
  // ---
  async findAll() {
    const users = await this.prisma.user.findMany();
    // Remove a senha de todos os usuários da lista
    return users.map((user) => this.exclude(user, ['passwordHash']));
  }

  // ---
  // BUSCAR UM USUÁRIO (por ID)
  // ---
  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`Usuário com ID "${id}" não encontrado`);
    }

    return this.exclude(user, ['passwordHash']);
  }

  // (Opcional, mas útil para login)
  async findOneByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      include: { tenant: true },// Inclui dados do tenant se necessário
    });
  }

  // ---
  // ATUALIZAR USUÁRIO
  // ---
  async update(id: string, updateUserDto: UpdateUserDto) {
    // (Nota: esta lógica não atualiza a senha. É um método separado)
    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: updateUserDto,
    });
    return this.exclude(updatedUser, ['passwordHash']);
  }

  // ---
  // REMOVER USUÁRIO
  // ---
  async remove(id: string) {
    const removedUser = await this.prisma.user.delete({
      where: { id },
    });
    return this.exclude(removedUser, ['passwordHash']);
  }

  // ---
  // ALTERAR SENHA (CHANGE PASSWORD)
  // ---
  async changePassword(userId: string, currentPass: string, newPass: string) {
    // 1. Busca o usuário com a senha atual (hash)
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado');
    }

    // 2. Verifica se a senha ATUAL bate com o banco
    const isMatch = await bcrypt.compare(currentPass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('A senha atual está incorreta');
    }

    // 3. Criptografa a NOVA senha
    const newHash = await bcrypt.hash(newPass, this.saltRounds);

    // 4. Salva no banco
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    return { message: 'Senha alterada com sucesso' };
  }
}