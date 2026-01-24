import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTemplateDto } from './dto/create-template.dto';
import { firstValueFrom } from 'rxjs';
import { TemplateCategory, TemplateStatus } from '@prisma/client';

@Injectable()
export class TemplatesService {
  private readonly logger = new Logger(TemplatesService.name);
  private readonly META_API_VERSION = 'v19.0';

  constructor(
    private prisma: PrismaService,
    private httpService: HttpService,
  ) {}

  // ======================================================
  // CREATE (DRAFT LOCAL)
  // ======================================================
  async create(tenantId: string, dto: CreateTemplateDto) {
    this.validateTemplate(dto.category, dto.components);

    const exists = await this.prisma.messageTemplate.findFirst({
      where: { tenantId, name: dto.name },
    });

    if (exists) {
      throw new BadRequestException('Já existe um template com este nome.');
    }

    return this.prisma.messageTemplate.create({
      data: {
        tenantId,
        name: dto.name,
        category: dto.category,
        language: dto.language,
        components: dto.components,
        status: TemplateStatus.DRAFT,
      },
    });
  }

  // ======================================================
  // LIST
  // ======================================================
  async findAll(tenantId: string) {
    return this.prisma.messageTemplate.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ======================================================
  // GET ONE
  // ======================================================
  async findOne(tenantId: string, id: string) {
    const template = await this.prisma.messageTemplate.findFirst({
      where: { id, tenantId },
    });

    if (!template) {
      throw new NotFoundException('Template não encontrado.');
    }

    return template;
  }

  // ======================================================
  // REMOVE (LOCAL ONLY)
  // ======================================================
  async remove(tenantId: string, id: string) {
    const template = await this.findOne(tenantId, id);

    if (template.status === TemplateStatus.PENDING) {
      throw new BadRequestException(
        'Não é possível remover template em análise pela Meta.',
      );
    }

    return this.prisma.messageTemplate.delete({
      where: { id },
    });
  }

  // ======================================================
  // SYNC STATUS (WEBHOOK / POLLING)
  // ======================================================
  async syncStatus(
    tenantId: string,
    wabaTemplateId: string,
    status: TemplateStatus,
    rejectionReason?: string,
  ) {
    const template = await this.prisma.messageTemplate.findFirst({
      where: { tenantId, wabaTemplateId },
    });

    if (!template) return;

    await this.prisma.messageTemplate.update({
      where: { id: template.id },
      data: {
        status,
        rejectionReason: rejectionReason ?? null,
      },
    });
  }

  // ======================================================
  // SUBMIT PARA META
  // ======================================================
  async submitToMeta(tenantId: string, templateId: string) {
    const template = await this.prisma.messageTemplate.findUnique({
      where: { id: templateId },
      include: { tenant: { include: { whatsappSession: true } } },
    });

    if (!template || template.tenantId !== tenantId) {
      throw new NotFoundException('Template não encontrado.');
    }

    const session = template.tenant?.whatsappSession;
    if (!session) {
      throw new ForbiddenException('Tenant sem WhatsApp conectado.');
    }

    const payload = this.buildMetaPayload(template);

    const url = `https://graph.facebook.com/${this.META_API_VERSION}/${session.wabaId}/message_templates`;

    try {
      const { data } = await firstValueFrom(
        this.httpService.post(url, payload, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        }),
      );

      return this.prisma.messageTemplate.update({
        where: { id: templateId },
        data: {
          status: TemplateStatus.PENDING,
          wabaTemplateId: data.id,
          rejectionReason: null,
        },
      });
    } catch (error: any) {
      const metaError = error.response?.data?.error;
      this.logger.error('Erro Meta:', metaError || error.message);

      await this.prisma.messageTemplate.update({
        where: { id: templateId },
        data: {
          rejectionReason: metaError?.message || 'Erro ao enviar para Meta',
        },
      });

      throw new BadRequestException(metaError?.message || 'Erro Meta');
    }
  }

  // ======================================================
  // VALIDAÇÃO ANTI-REPROVAÇÃO
  // ======================================================
  private validateTemplate(category: TemplateCategory, components: any[]) {
    const body = components.find(c => c.type === 'BODY');
    if (!body?.text) {
      throw new BadRequestException('Template precisa de BODY com texto.');
    }

    if (category === TemplateCategory.MARKETING) {
      const hasContext =
        body.text.includes('recebeu') ||
        body.text.includes('porque') ||
        body.text.includes('se cadastrou');

      if (!hasContext) {
        throw new BadRequestException(
          'Template de marketing exige contexto explícito.',
        );
      }

      const hasQuickReply = components
        .find(c => c.type === 'BUTTONS')
        ?.buttons?.some((b: any) => b.type === 'QUICK_REPLY');

      if (hasQuickReply) {
        throw new BadRequestException(
          'Quick Reply não é permitido em templates de marketing.',
        );
      }
    }
  }

  // ======================================================
  // BUILDER META COM EXAMPLES
  // ======================================================
  private buildMetaPayload(template: any) {
    const components = template.components.map((c: any) => {
      if (c.type === 'BODY') {
        const vars = c.text.match(/{{\d+}}/g) || [];
        return {
          type: 'BODY',
          text: c.text,
          ...(vars.length && {
            example: {
              body_text: [vars.map((_, i) => `Exemplo ${i + 1}`)],
            },
          }),
        };
      }
      return c;
    });

    return {
      name: template.name,
      language: template.language,
      category: template.category,
      allow_category_change: true,
      components,
    };
  }
  async syncStatusFromMeta(tenantId: string, templateId: string) {
  const template = await this.prisma.messageTemplate.findFirst({
    where: { id: templateId, tenantId },
  });

  if (!template?.wabaTemplateId) {
    throw new Error('Template ainda não foi enviado para a Meta.');
  }

  // 🔁 Aqui você chamaria a API da Meta
  // Exemplo MOCK (substitua pela chamada real)
  const metaResponse = {
    status: 'APPROVED', // ou REJECTED / PAUSED
    rejection_reason: null,
  };

  return this.prisma.messageTemplate.update({
    where: { id: templateId },
    data: {
      status: metaResponse.status as TemplateStatus,
      rejectionReason: metaResponse.rejection_reason,
    },
  });
}

}

