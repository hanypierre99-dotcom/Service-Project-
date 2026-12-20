import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { RawBodyRequest } from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RawBodyRequest<Request>>();
    const signature = request.header('x-dinedash-signature')?.replace(/^sha256=/i, '');
    const secret = this.config.get<string>('WEBHOOK_SECRET');
    if (!secret || !signature || !request.rawBody) throw new UnauthorizedException('Webhook signature is required');
    if (!/^[a-f0-9]{64}$/i.test(signature)) throw new UnauthorizedException('Invalid webhook signature');

    const expected = createHmac('sha256', secret).update(request.rawBody).digest();
    let received: Buffer;
    try {
      received = Buffer.from(signature, 'hex');
    } catch {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    return true;
  }
}