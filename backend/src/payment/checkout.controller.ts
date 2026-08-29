import { Controller, Post, Body } from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { ProcessCheckoutDto } from './dto/process-checkout.dto';

@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  // Rota pública para a sua tela de vendas
  @Post('process')
  async processCheckout(@Body() body: ProcessCheckoutDto) {
    return this.checkoutService.handleNewCheckout(body);
  }
}