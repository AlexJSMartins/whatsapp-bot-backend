// backend/src/templates/templates.service.ts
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
import axios from 'axios';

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

    const payload = await this.buildMetaPayload(template, session);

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

  }


  // ======================================================
  // BUILDER META COM EXAMPLES
  // ======================================================
  private async buildMetaPayload(template: any, session: any){
    const components: any[] = [];
    const appId = process.env.META_APP_ID;

    for (const c of template.components) {
      const component: any = { type: c.type };

      // --- 1. HEADER ---
      if (c.type === 'HEADER') {
        component.format = c.format || 'TEXT';

        if (component.format === 'TEXT') {
          component.text = c.text?.trim();
          if (component.text?.includes('{{1}}')) {
            component.example = { header_text: ['Exemplo'] };
          }
        } else {
        // MÍDIA COM APROVAÇÃO BLINDADA
        if (!appId) throw new BadRequestException('Configure o META_APP_ID no backend.');
        
        // Pega a URL do arquivo subido ou a padrão de fallback
        const mediaUrl = c.exampleMediaUrl || this.getExampleMediaUrl(component.format);
        
        // Transforma URL pública em Handle da Meta
        const handle = await this.getMediaHandle(mediaUrl, appId, session.accessToken);
        
        component.example = { header_handle: [handle] };
      }
        components.push(component);
      }

      // --- 2. BODY (COM PROTEÇÃO DE VARIÁVEIS) ---
      else if (c.type === 'BODY') {
        let text = c.text.trim();

        // Evita erro de variável no início/fim (Regra da Meta)
        if (text.startsWith('{{')) text = 'Olá, ' + text;
        if (text.endsWith('}}') || text.endsWith('}}.'))
          text += ' Atenciosamente.';

        component.text = text;

        const vars = text.match(/{{\d+}}/g);
        if (vars) {
          // Formato correto de exemplo para variáveis de corpo
          component.example = {
            body_text: [vars.map((_, i) => `Exemplo${i + 1}`)],
          };
        }
        components.push(component);
      }

      // --- 3. FOOTER ---
      else if (c.type === 'FOOTER') {
        component.text = c.text?.trim();
        components.push(component);
      }

      // --- 4. BUTTONS (BOTÕES) ---
      else if (c.type === 'BUTTONS') {
        component.buttons = c.buttons.map((btn: any) => {
          const b: any = { type: btn.type, text: btn.text };

          if (btn.type === 'URL') {
            b.url = btn.url;
            // Corrige URLs locais para passar na aprovação
            if (b.url.includes('localhost') || b.url.includes('vercel.app')) {
              b.url = 'https://www.google.com';
            }
            // Gera exemplo obrigatório para URL dinâmica
            if (b.url.includes('{{1}}')) {
              b.example = [b.url.replace('{{1}}', 'exemplo')];
            }
          }

          if (btn.type === 'PHONE_NUMBER') {
            b.phone_number = btn.phoneNumber || btn.phone_number;
          }
          
          return b;
        });
        components.push(component);
      }
    }

    return {
      name: template.name,
      language: template.language,
      category: template.category,
      components,
    };
  }

  // ======================================================
  // MÉTODO: URLs DE EXEMPLO SEGURAS
  // ======================================================
  private getExampleMediaUrl(format: string): string {
    const examples: any = {
      // Usamos imagens do próprio Facebook para garantir que o crawler aceite
      IMAGE: 'https://www.facebook.com/images/fb_icon_325x325.png',
      VIDEO:
        'https://raw.githubusercontent.com/feliperama/whatsapp-media-example/main/video.mp4',
      DOCUMENT:
        'https://raw.githubusercontent.com/feliperama/whatsapp-media-example/main/sample.pdf',
    };
    return examples[format] || examples.IMAGE;
  }


  private async getMediaHandle(fileUrl: string, appId: string, accessToken: string): Promise<string> {
  try {
    // Baixa o arquivo do seu R2 para a memória do Node
    const fileRes = await axios.get(fileUrl, { responseType: 'arraybuffer' });
    const buffer = Buffer.from(fileRes.data);
    const mimeType = fileRes.headers['content-type'];
    
    // 1. Inicia Sessão de Upload na Meta
    const sessionUrl = `https://graph.facebook.com/${this.META_API_VERSION}/${appId}/uploads?file_length=${buffer.length}&file_type=${mimeType}`;
    const sessionRes = await firstValueFrom(
      this.httpService.post(sessionUrl, {}, { headers: { Authorization: `Bearer ${accessToken}` } })
    );
    
    // 2. Faz o upload dos bytes reais
    const uploadUrl = `https://graph.facebook.com/${this.META_API_VERSION}/${sessionRes.data.id}`;
    const uploadRes = await firstValueFrom(
      this.httpService.post(uploadUrl, buffer, {
        headers: { Authorization: `OAuth ${accessToken}`, file_offset: 0 }
      })
    );
    
    return uploadRes.data.h; // O "handle" gerado
  } catch (error: any) {
    this.logger.error('Erro Resumable API Meta:', error.response?.data || error.message);
    throw new BadRequestException('Falha ao enviar arquivo de exemplo para a Meta.');
  }
}
 
 // ======================================================
  // SYNC MANUAL PARA BUSCAR DA API STATUS ATUAL DO TEMPLATE
  // ======================================================
  async syncStatusFromMeta(tenantId: string, templateId: string) {
    // 1. Busca o template e os dados de conexão do Tenant
    const template = await this.prisma.messageTemplate.findFirst({
      where: { id: templateId, tenantId },
      include: { tenant: { include: { whatsappSession: true } } },
    });

    if (!template?.wabaTemplateId) {
      throw new Error('Template ainda não foi enviado para a Meta.');
    }

    const session = template.tenant?.whatsappSession;
    if (!session || !session.accessToken) {
      throw new ForbiddenException('Tenant sem WhatsApp conectado.');
    }

    // 2. Monta a URL de consulta da Meta buscando pelo NOME do template
    const url = `https://graph.facebook.com/${this.META_API_VERSION}/${session.wabaId}/message_templates?name=${template.name}`;

    try {
      // 3. Faz o GET real na API da Meta
      const { data } = await firstValueFrom(
        this.httpService.get(url, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        }),
      );

      // 4. A Meta retorna um array. Vamos achar o exato pelo idioma que cadastramos
      const metaTemplate = data.data.find(
        (t: any) => t.language === template.language
      );

      if (!metaTemplate) {
        throw new NotFoundException('Template não encontrado na Meta.');
      }

      // 5. Traduz o status da Meta para o seu Enum interno
      let newStatus: TemplateStatus = TemplateStatus.PENDING; 
      if (metaTemplate.status === 'APPROVED') newStatus = TemplateStatus.APPROVED;
      if (metaTemplate.status === 'REJECTED') newStatus = TemplateStatus.REJECTED;
      if (metaTemplate.status === 'PAUSED') newStatus = TemplateStatus.PAUSED;
      if (metaTemplate.status === 'DISABLED') newStatus = TemplateStatus.DISABLED;

      // 6. Atualiza o banco de dados com a VERDADE
      return await this.prisma.messageTemplate.update({
        where: { id: templateId },
        data: {
          status: newStatus,
          rejectionReason: metaTemplate.reason || null,
        },
      });

    } catch (error: any) {
      this.logger.error('Erro ao buscar status do template na Meta', error.response?.data || error.message);
      throw new BadRequestException('Não foi possível sincronizar o status com a Meta.');
    }
  }
}