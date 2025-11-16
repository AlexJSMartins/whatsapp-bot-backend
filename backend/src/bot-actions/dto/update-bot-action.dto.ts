import { PartialType } from '@nestjs/mapped-types';
import { CreateBotActionDto } from './create-bot-action.dto';

export class UpdateBotActionDto extends PartialType(CreateBotActionDto) {}
