import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AuthGuard } from '@nestjs/passport';


@UseGuards(AuthGuard('jwt'))
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  async getSummary(@Req() req, @Query('days') days?: string) {
    // Pega o Tenant ID do usuário logado (assumindo que seu JWT Strategy coloca o user no req)
    const tenantId = req.user.tenantId; 
    
    const daysNumber = days ? parseInt(days) : 7;
    
    return this.dashboardService.getSummary(tenantId, daysNumber);
  }
}

