import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthGuard } from '@nestjs/passport';


@UseGuards(AuthGuard('jwt')) 
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Get()
  findAll() {
    return this.userService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(id, updateUserDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userService.remove(id);
  }
  // NOVA ROTA: PATCH /user/change-password
  @UseGuards(AuthGuard('jwt')) // Exige token
  @Patch('change-password')
  async changePassword(@Req() req, @Body() body: { currentPassword: string; newPassword: string }) {
    // Pega o ID do usuário de dentro do Token (req.user.userId)
    
    const userId = req.user.userId;
    
    return this.userService.changePassword(
      userId,
      body.currentPassword,
      body.newPassword,
    );
  }
}

