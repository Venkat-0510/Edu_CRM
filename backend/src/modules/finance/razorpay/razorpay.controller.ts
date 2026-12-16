import { Body, Controller, Headers, HttpCode, Post, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { JwtAuthGuard } from '../../core/auth/guards/jwt-auth.guard';
import { RazorpayService } from './razorpay.service';

@Controller('payments/razorpay')
export class RazorpayController {
  constructor(private readonly razorpayService: RazorpayService) {}

  @Post('create-order')
  @UseGuards(JwtAuthGuard)
  async createOrder(
    @Body()
    body: {
      amount: number;
      currency?: string;
      receipt?: string;
      notes?: Record<string, string>;
    }
  ) {
    const data = await this.razorpayService.createOrder(body);
    return { success: true, data };
  }

  @Post('verify')
  @UseGuards(JwtAuthGuard)
  async verifyPayment(
    @Body()
    body: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }
  ) {
    const data = this.razorpayService.verifyPaymentSignature(body);
    return { success: true, data };
  }

  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(
    @Req() req: any,
    @Headers('x-razorpay-signature') signature: string
  ) {
    const rawBody =
      typeof req.rawBody === 'string'
        ? req.rawBody
        : JSON.stringify(req.body || {});
    const isValid = this.razorpayService.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      throw new BadRequestException('Invalid webhook signature');
    }
    return { received: true };
  }
}
