import { Module } from '@nestjs/common';
import { GameGateway } from './game.gateway';
import { LobbyService } from './lobby.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  providers: [GameGateway, LobbyService],
  exports: [LobbyService],
})
export class GameModule {}
