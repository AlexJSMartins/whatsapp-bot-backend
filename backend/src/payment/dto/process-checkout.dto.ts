import { IsString, IsEmail, IsNotEmpty, IsOptional, IsEnum, IsNumber } from 'class-validator';

export class ProcessCheckoutDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string; // A senha que o lead quer usar no seu SaaS

  @IsString()
  @IsNotEmpty()
  tenantName!: string; // Nome da empresa/bot

  @IsString()
  @IsNotEmpty()
  cpfCnpj!: string;

  @IsString()
  @IsNotEmpty()
  planId!: string; // O ID do SaaSPlan do seu banco de dados

  @IsEnum(['PIX', 'CREDIT_CARD', 'BOLETO'])
  billingType!: 'PIX' | 'CREDIT_CARD' | 'BOLETO';

  @IsOptional()
  @IsString()
  postalCode?: string; // Obrigatório para antifraude do cartão (CEP)

  @IsOptional()
  @IsString()
  addressNumber?: string; // Obrigatório para antifraude do cartão

  @IsOptional()
  @IsString()
  phone?: string; // Obrigatório para antifraude do cartão

  // ==========================================
  // DADOS DO CARTÃO (O backend usa e descarta)
  // ==========================================
  @IsOptional()
  @IsString()
  cardNumber?: string;

  @IsOptional()
  @IsString()
  cardName?: string;

  @IsOptional()
  @IsString()
  cardExpiry?: string;

  @IsOptional()
  @IsString()
  cardCvv?: string;

  @IsOptional()
  @IsNumber()
  installments?: number;
}