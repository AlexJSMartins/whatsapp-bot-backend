// src/auth/dto/signup.dto.ts
import { CreateUserDto } from 'src/user/dto/create-user.dto';
import { IsString, IsNotEmpty } from 'class-validator';
import { PickType } from '@nestjs/mapped-types'; // Pacote já instalado pelo Nest

// O SignUpDto "herda" os campos (name, email, password) do CreateUserDto
export class SignUpDto extends PickType(CreateUserDto, [
  'name',
  'email',
  'password',
] as const) {

  // E adiciona o campo que faltava
  @IsString()
  @IsNotEmpty()
  tenantName: string;
}