import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsInt,
  IsEnum,
} from 'class-validator';
import { MessageRole } from '@prisma/client';
export class CreateMessageDto {
  @IsString()
  @IsNotEmpty()
  body: string;

  // 3. SUBSTITUA 'fromMe' por 'role'
  @IsEnum(MessageRole) // Valida se o valor é 'USER' ou 'MODEL'
  @IsNotEmpty()
  role: MessageRole;

  @IsUUID()
  @IsNotEmpty()
  contactId: string;

  // 4. SUBSTITUA 'ack' por 'status' (opcional)
  @IsString()
  @IsOptional()
  status?: string;

  // 5. Adicione os outros campos do schema
  @IsString()
  @IsOptional()
  type?: string;

  @IsString()
  @IsOptional()
  mediaUrl?: string;

  @IsString()
  @IsOptional()
  mimeType?: string;
}