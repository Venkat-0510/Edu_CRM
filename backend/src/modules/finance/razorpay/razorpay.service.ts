import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const Razorpay = require('razorpay');

@Injectable()
export class RazorpayService {
  private readonly logger = new Logger(RazorpayService.name);

  constructor(private readonly configService: ConfigService) {}

  private getCredentials() {
    const keyId = this.configService.get<string>('RAZORPAY_KEY_ID') || '';
    const keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET') || '';
    const webhookSecret = this.configService.get<string>('RAZORPAY_WEBHOOK_SECRET') || '';
    return { keyId, keySecret, webhookSecret };
  }

  private getClient() {
    const { keyId, keySecret } = this.getCredentials();
    if (!keyId || !keySecret) {
      throw new BadRequestException(
        'Razorpay credentials are not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.'
      );
    }
    return new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  async createOrder(params: {
    amount: number;
    currency?: string;
    receipt?: string;
    notes?: Record<string, string>;
  }) {
    if (!params.amount || params.amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0');
    }

    const { keyId } = this.getCredentials();
    const client = this.getClient();

    try {
      const order = await client.orders.create({
        amount: Math.round(params.amount * 100), // Razorpay expects paise
        currency: params.currency || 'INR',
        receipt: params.receipt || `rcpt_${Date.now()}`,
        notes: params.notes || {},
      });

      return {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt,
        keyId,
      };
    } catch (err: any) {
      this.logger.error('Failed to create Razorpay order', err?.message || err);
      throw new InternalServerErrorException(
        err?.error?.description || err?.message || 'Failed to create Razorpay order'
      );
    }
  }

  verifyPaymentSignature(params: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) {
    const { keySecret } = this.getCredentials();
    if (!keySecret) {
      throw new BadRequestException('RAZORPAY_KEY_SECRET is not configured');
    }

    const body = `${params.razorpay_order_id}|${params.razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(body)
      .digest('hex');

    const isValid = expectedSignature === params.razorpay_signature;
    if (!isValid) {
      throw new BadRequestException('Invalid Razorpay payment signature');
    }

    return {
      verified: true,
      orderId: params.razorpay_order_id,
      paymentId: params.razorpay_payment_id,
    };
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const { webhookSecret } = this.getCredentials();
    if (!webhookSecret || !signature) return false;

    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    return expected === signature;
  }
}
