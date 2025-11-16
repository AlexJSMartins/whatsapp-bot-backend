import { IsString, IsNotEmpty, IsEnum } from 'class-validator';

export class UpdateTagDto {
  @IsString()
  @IsNotEmpty()
  tag: string;

  @IsEnum(['add', 'remove'])
  action: 'add' | 'remove';
}