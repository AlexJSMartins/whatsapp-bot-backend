// backend/src/campaign/campaign.gateway.ts
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' } })
export class CampaignGateway {
  @WebSocketServer()
  server!: Server;

  emitProgress(batchId: string, status: 'success' | 'failed') {
    // Emite um evento único para este lote específico
    this.server.emit(`campaign_progress_${batchId}`, { status });
  }
}