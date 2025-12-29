// backend/src/user/user.controller.ts

import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { NotificationService } from 'src/notification/notification.service';
import { AuthGuard } from '@nestjs/passport';


@UseGuards(AuthGuard('jwt')) 
@Controller('user')
export class UserController {
  constructor(
    private readonly userService: UserService, 
    private readonly notificationService: NotificationService) {}
  

  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Patch('fcm-token')
  saveToken(@Req() req, @Body() body: { token: string }) {
    // Usa o ID do usuário logado
    return this.notificationService.saveToken(req.user.userId, body.token);
  }

  // PATCH /user/change-password

  @UseGuards(AuthGuard('jwt'))
  @Patch('change-password')
  async changePassword(@Req() req, @Body() body: any) {
    // Blindagem: pega o ID não importa como a Strategy devolveu
    const userId = req.user['userId'] || req.user['id'] || req.user['sub'];

    return this.userService.changePassword(
      userId,
      body.currentPassword,
      body.newPassword,
    );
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
  
}

