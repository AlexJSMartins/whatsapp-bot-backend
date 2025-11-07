import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsInt,
} from 'class-validator';

export class CreateMessageDto {
  @IsString()
  @IsNotEmpty()
  body: string;

  @IsBoolean()
  @IsNotEmpty()
  fromMe: boolean; // true = enviada pelo bot, false = recebida do cliente

  @IsInt()
  @IsOptional()
  ack?: number; // 1, 2, 3... (status da msg)

  @IsUUID()
  @IsNotEmpty()
  contactId: string; // O ID do Contato ao qual esta msg pertence
}