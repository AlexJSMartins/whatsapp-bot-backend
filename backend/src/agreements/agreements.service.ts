import { Injectable } from '@nestjs/common';
import { CreateAgreementDto } from './dto/create-agreement.dto';
import { UpdateAgreementDto } from './dto/update-agreement.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { AcceptAgreementDto } from './dto/accept-agreement.dto';

@Injectable()
export class AgreementsService {
  // Defina qual é a versão atual exigida pelo sistema
  private readonly CURRENT_VERSION = 'v1.0 - 13/02/2026';

  constructor(private prisma: PrismaService) {}

  async saveAcceptance(
    userId: string,
    tenantId: string,
    dto: AcceptAgreementDto,
    ipAddress: string,
    userAgent: string,
  ) {
    return this.prisma.userAgreement.create({
      data: {
        userId,
        tenantId,
        documentType: dto.documentType,
        documentVersion: dto.documentVersion,
        ipAddress,
        userAgent,
      },
    });
  }

  async checkAcceptanceStatus(userId: string) {
    // Busca o último aceite do usuário
    const latestAgreement = await this.prisma.userAgreement.findFirst({
      where: { 
        userId,
        documentType: 'TERMS_AND_PRIVACY'
      },
      orderBy: { acceptedAt: 'desc' },
    });

    // Se não tem aceite, ou a versão do banco é diferente da atual exigida, bloqueia
    const hasAcceptedLatest = latestAgreement?.documentVersion === this.CURRENT_VERSION;

    return {
      hasAcceptedLatest,
      currentRequiredVersion: this.CURRENT_VERSION,
    };
  }
}