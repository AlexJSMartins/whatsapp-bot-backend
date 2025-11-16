import { IsEnum } from 'class-validator';
import { BotStatus } from '@prisma/client'; 

export class ToggleStatusDto {
  @IsEnum(BotStatus) // Garante que o valor seja 'ACTIVE' ou 'PAUSED'
  status: BotStatus;
}