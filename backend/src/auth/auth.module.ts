import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordCipherService } from './password-cipher.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { WsAuthGuard } from './ws-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      global: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordCipherService,
    JwtAuthGuard,
    WsAuthGuard,
    PrismaService,
  ],
  exports: [AuthService, JwtAuthGuard, WsAuthGuard, PrismaService],
})
export class AuthModule {}
