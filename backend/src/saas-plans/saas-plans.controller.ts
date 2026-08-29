// src/saas-plans/saas-plans.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { SaaSPlansService } from './saas-plans.service';
import { CreateSaasPlanDto } from './dto/create-saas-plan.dto';
import { UpdateSaasPlanDto } from './dto/update-saas-plan.dto';

@Controller('saas-plans')
export class SaaSPlansController {
  constructor(private readonly saasPlansService: SaaSPlansService) {}


  // --- ROTA PÚBLICA PARA A LANDING PAGE E CHECKOUT ---
  @Get('public')
  findAllPublic() {
    return this.saasPlansService.findPublicPlans(); // Usa o método seguro!
  }
  
  // --- SEGURANÇA SIMPLES ---
  private validateAdmin(secret: string) {
    if (secret !== process.env.ADMIN_SECRET_KEY) {
      throw new UnauthorizedException('Acesso negado: Chave Mestra inválida');
    }
  }

  @Post()
  create(
    @Body() createDto: CreateSaasPlanDto,
    @Headers('painel-adm') secret: string // Header especial
  ) {
    this.validateAdmin(secret);
    return this.saasPlansService.create(createDto);
  }

  @Get()
  findAll(@Headers('painel-adm') secret: string) {
    this.validateAdmin(secret);
    return this.saasPlansService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Headers('painel-adm') secret: string) {
    this.validateAdmin(secret);
    return this.saasPlansService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateDto: UpdateSaasPlanDto,
    @Headers('painel-adm') secret: string
  ) {
    this.validateAdmin(secret);
    return this.saasPlansService.update(id, updateDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Headers('painel-adm') secret: string) {
    this.validateAdmin(secret);
    return this.saasPlansService.remove(id);
  }

  
}