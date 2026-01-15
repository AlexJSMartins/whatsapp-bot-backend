import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class CreateTenantDto {
  @IsString()
  @IsNotEmpty()
  name: string; // Nome Público (ex: Atendimento Loja)

  @IsString()
  @IsOptional()
  internalName?: string; // Nome Interno (ex: Bot Promoção Natal)

  @IsString()
  @IsOptional()
  companyName?: string;

  // --- MUDANÇA: Vínculo com a Sessão do WhatsApp ---
  @IsString()
  @IsNotEmpty()
  whatsappSessionId: string; // O ID selecionado no Dropdown (Obrigatório)

  // --- Configurações de IA ---
  @IsString()
  @IsOptional()
  geminiApiKey?: string;

  @IsString()
  @IsOptional()
  botName?: string;

  @IsString()
  @IsOptional()
  geminiPromptTemplate?: string;
  
  @IsString()
  @IsOptional()
  salesPageUrl?: string;
}