// backend/src/user/user.controller.ts

import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { NotificationService } from 'src/notification/notification.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly notificationService: NotificationService
  ) { }

  // ==========================================
  //  ROTAS PÚBLICAS (NÃO PRECISAM DE JWT)
  // ==========================================

  @Post('forgot-password')
  async forgotPassword(@Body('email') email: string) {
    return this.userService.forgotPassword(email);
  }

  @Patch('reset-password')
  async resetPassword(@Body() body: any) {
    return this.userService.resetPassword(body.token, body.newPassword);
  }


  // ==========================================
  //  ROTAS PRIVADAS (PRECISAM DE JWT)
  // ==========================================

  @UseGuards(AuthGuard('jwt')) // Agora o Guard fica em cima de cada rota individualmente
  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch('fcm-token')
  saveToken(@Req() req, @Body() body: { token: string }) {
    return this.notificationService.saveToken(req.user.userId, body.token);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch('change-password')
  async changePassword(@Req() req, @Body() body: any) {
    const userId = req.user['userId'] || req.user['id'] || req.user['sub'];
    return this.userService.changePassword(
      userId,
      body.currentPassword,
      body.newPassword,
    );
  }

  @UseGuards(AuthGuard('jwt'))
  @Get()
  findAll() {
    return this.userService.findAll();
  }

  @UseGuards(AuthGuard('jwt'))
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.userService.findOne(id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(id, updateUserDto);
  }

  @UseGuards(AuthGuard('jwt'))
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userService.remove(id);
  }
}