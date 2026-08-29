// backend/src/auth/auth.service.ts
import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserService } from 'src/user/user.service';
import { SignUpDto } from './dto/signup.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';
import { User } from '@prisma/client';

@Injectable()
export class AuthService {
  private readonly saltRounds = 10;

  constructor(
    private prisma: PrismaService,
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  // --- CADASTRO INTERNO (VIA WEBHOOK DE PAGAMENTO) ---
  async signUpInternal(data: { name: string; email: string; password: string; tenantName: string }) {
    const { name, email, password, tenantName } = data;

    // Verifica se já existe
    const userExists = await this.userService.findOneByEmail(email);
    if (userExists) {
        throw new Error('User already exists'); // Controller trata esse erro
    }

    const passwordHash = await bcrypt.hash(password, 10);

    return this.prisma.$transaction(async (tx) => {
      const newTenant = await tx.tenant.create({
        data: { 
            name: tenantName,
            status: 'ACTIVE', // Já nasce ativo pois pagou
            planType: 'MENSAL', // Default seguro, webhook pode atualizar depois
            expiresAt: new Date(new Date().setMonth(new Date().getMonth() + 1)) // 1 mês garantido
        },
      });

      const newUser = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          tenantId: newTenant.id,
        },
      });

      const { passwordHash: _, ...userWithoutPassword } = newUser;
      return { user: userWithoutPassword };
    });
  }

  // --- CADASTRO PÚBLICO (TELA DE REGISTRO) ---
  async signUp(signUpDto: SignUpDto) {
    const { name, email, password, tenantName } = signUpDto;

    // 1. Verifica duplicidade (Melhoria de UX)
    const userExists = await this.userService.findOneByEmail(email);
    if (userExists) {
        throw new ConflictException('E-mail já está em uso.');
    }

    return this.prisma.$transaction(async (tx) => {
      // 2. Criar o Tenant (Com Trial de 3 dias opcional)
      const newTenant = await tx.tenant.create({
        data: { 
            name: tenantName,
            status: 'TRIAL',
            // Opcional: Dar 3 dias grátis para quem se cadastra
            expiresAt: new Date(new Date().setDate(new Date().getDate() + 3)) 
        },
      });

      // 3. Criptografar a senha
      const passwordHash = await bcrypt.hash(password, this.saltRounds);

      // 4. Criar o Usuário
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          tenantId: newTenant.id,
        },
      });

      // 5. Gerar Token
      const payload = {
        sub: newUser.id,
        email: newUser.email,
        tenantId: newTenant.id,
      };

      const { passwordHash: _, ...userWithoutPassword } = newUser;

      return {
        access_token: this.jwtService.sign(payload),
        user: userWithoutPassword,
      };
    });
  }

  // --- VALIDAÇÃO (LOGIN) ---
  async validateUser(loginDto: LoginDto): Promise<User | null> {
    const user = await this.userService.findOneByEmail(loginDto.email);

    if (!user) {
      throw new UnauthorizedException('Email ou senha inválidos');
    }

    // ========================================================
    // BLOQUEIOS DE ACESSO BASEADOS NO PAGAMENTO (AS TRAVAS)
    // ========================================================
    if (user.tenant) {
        const status = user.tenant.status;

        // 1. O cliente fez o checkout, mas o Pix/Boleto ainda não compensou
        if (status === 'PENDING_PAYMENT') {
            throw new UnauthorizedException(
                'Seu pagamento ainda está sendo processado ou aguardando pagamento.'
            );
        }

        // 2. O cliente foi banido, teve chargeback ou cancelou
        if (status === 'CANCELED' || status === 'BANNED') {
            throw new UnauthorizedException(
                'Sua conta foi suspensa. Entre em contato com o suporte.'
            );
        }
    }

    const isPasswordMatching = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (user && isPasswordMatching) {
      return user;
    }

    throw new UnauthorizedException('Email ou senha inválidos');
  }

  // --- GERAR TOKEN (LOGIN) ---
  async login(user: User) {
    const payload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
    };
  
    const { passwordHash: _, ...userWithoutPassword } = user;

    return {
      access_token: this.jwtService.sign(payload),
      user: userWithoutPassword,
    };
  }
}