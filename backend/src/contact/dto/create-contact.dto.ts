// src/contact/dto/create-contact.dto.ts
import { IsString, IsNotEmpty, IsOptional, IsUUID } from 'class-validator';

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
}