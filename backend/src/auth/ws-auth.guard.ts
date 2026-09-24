import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Socket } from 'socket.io';

export interface SocketUser {
  sub: string;
  username: string;
}

export type AuthenticatedSocket = Socket & { data: { user: SocketUser } };

/**
 * Validates the JWT sent as the Socket.IO auth token during the handshake,
 * attaching the user payload to `socket.data.user`.
 */
@Injectable()
export class WsAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<Socket>();
    const token =
      (client.handshake.auth?.['token'] as string | undefined) ??
      (client.handshake.headers.authorization?.startsWith('Bearer ')
        ? client.handshake.headers.authorization.slice(7)
        : undefined);

    if (!token) {
      client.disconnect(true);
      return false;
    }

    try {
      const payload = await this.jwtService.verifyAsync<SocketUser>(token, {
        secret: this.config.get<string>('JWT_SECRET'),
      });
      client.data['user'] = payload;
      return true;
    } catch {
      client.disconnect(true);
      return false;
    }
  }
}
