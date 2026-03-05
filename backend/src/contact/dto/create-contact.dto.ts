// src/contact/dto/create-contact.dto.ts
import { IsString, IsNotEmpty, IsOptional, IsUUID, IsArray } from 'class-validator';

export class CreateContactDto {
  @IsString()
  @IsNotEmpty()
  waId: string; // Ex: "551199998888@c.us"

  @IsString()
  @IsOptional()
  name?: string; // Opcional

  @IsUUID()
  @IsNotEmpty()
  tenantId: string; // ID da empresa à qual este contato pertence

  @IsArray()
  @IsString({ each: true }) // Garante que cada item dentro do array seja uma string
  @IsOptional()
  tags?: string[];
}