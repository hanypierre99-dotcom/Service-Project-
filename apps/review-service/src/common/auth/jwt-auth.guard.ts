import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthenticatedRequest } from './auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly config: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.headers?.['authorization']?.replace(/^Bearer\s+/i, '');
    if (!token) throw new UnauthorizedException('Bearer token is required');

    try {
      const payload = await this.jwt.verifyAsync<{ sub?: string; userId?: string; role?: string; roles?: string[] }>(token, {
        secret: this.config.getOrThrow<string>('JWT_SECRET'),
      });
      const id = payload.sub ?? payload.userId;
      if (!id) throw new UnauthorizedException('Token is missing a user identifier');
      request.user = { id, roles: (payload.roles ?? (payload.role ? [payload.role] : [])).map((role) => role.toLowerCase()) };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired bearer token');
    }
  }
}