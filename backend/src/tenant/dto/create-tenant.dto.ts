import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class CreateTenantDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  companyName?: string;

  @IsString()
  @IsOptional()
  phoneNumberId?: string;

  @IsString()
  @IsOptional()
  metaAccessToken?: string;

  @IsString()
  @IsOptional()
  metaVerifyToken?: string;

  @IsString()
  @IsOptional()
  geminiApiKey?: string;

  @IsString()
  @IsOptional()
  botName?: string;

  @IsString()
  @IsOptional()
  geminiPromptTemplate?: string;
}