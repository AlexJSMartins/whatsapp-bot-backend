import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserService } from 'src/user/user.service';
import { SignUpDto } from './dto/signup.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';
import { User } from '@prisma/client'; // Importe o tipo 'User'

@Injectable()
export class AuthService {
  private readonly saltRounds = 10;

  constructor(
    private prisma: PrismaService,
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  // ---
  // FUNÇÃO DE CADASTRO (SIGNUP)
  // ---
  async signUp(signUpDto: SignUpDto) {
    const { name, email, password, tenantName } = signUpDto;

    return this.prisma.$transaction(async (tx) => {
      // 1. Criar o Tenant
      const newTenant = await tx.tenant.create({
        data: { name: tenantName },
      });

      // 2. Criptografar a senha
      const passwordHash = await bcrypt.hash(password, this.saltRounds);

      // 3. Criar o Usuário
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          tenantId: newTenant.id,
        },
      });

      // 4. Gerar o payload do token
      const payload = {
        sub: newUser.id,
        email: newUser.email,
        tenantId: newTenant.id,
      };

      // 5. Remove a senha da resposta (MÉTODO CORRIGIDO)
      const { passwordHash: _, ...userWithoutPassword } = newUser;

      return {
        access_token: this.jwtService.sign(payload),
        user: userWithoutPassword, // Retorna o usuário sem a senha
      };
    });
  }

  // ---
  // FUNÇÃO DE VALIDAÇÃO (LOGIN)
  // ---
  async validateUser(loginDto: LoginDto): Promise<User | null> {
    // Retorna o usuário COMPLETO (com hash) se for válido
    const user = await this.userService.findOneByEmail(loginDto.email);

    if (!user) {
      throw new UnauthorizedException('Email ou senha inválidos');
    }

    const isPasswordMatching = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (user && isPasswordMatching) {
      // (CORREÇÃO) Removemos o 'delete'. Retornamos o usuário com hash.
      return user;
    }

    throw new UnauthorizedException('Email ou senha inválidos');
  }

  // ---
  // FUNÇÃO DE LOGIN (GERAR TOKEN)
  // ---
  async login(user: User) { // Recebe o usuário completo
    const payload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
    };

    // (CORREÇÃO) Removemos o hash aqui, antes de enviar ao cliente
    const { passwordHash: _, ...userWithoutPassword } = user;

    return {
      access_token: this.jwtService.sign(payload),
      user: userWithoutPassword, // Retorna o usuário limpo
    };
  }
}