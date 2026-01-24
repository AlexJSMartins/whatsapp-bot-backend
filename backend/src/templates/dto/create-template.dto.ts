import { IsEnum, IsNotEmpty, IsString, Matches, IsArray } from 'class-validator';
import { TemplateCategory } from '@prisma/client';

export class CreateTemplateDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9_]+$/, {
    message:
      'O nome do template deve conter apenas letras minúsculas, números e underline (_).',
  })
  name: string;

  @IsEnum(TemplateCategory)
  category: TemplateCategory;

  @IsString()
  language: string = 'pt_BR';

  @IsArray()
  @IsNotEmpty()
  components: Array<{
    type: 'BODY' | 'HEADER' | 'FOOTER' | 'BUTTONS';
    text?: string;
    buttons?: any[];
  }>;
}
