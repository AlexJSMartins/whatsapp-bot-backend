// backend/src/events/events.gateway.ts
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: {
    origin: '*', // <--- ISSO LIBERA A CONEXÃO DO REACT (Localhost)
    methods: ['GET', 'POST'],
    credentials: true,
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // Injetamos o JwtService para validar o token
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService
  ) {}

  async handleConnection(client: Socket) {
    try {
      // 2. SEGURANÇA JWT: Busca o token no handshake
      // O front deve enviar: socket = io(URL, { auth: { token: '...' } })
      // ou nos headers. Vamos tentar pegar dos dois lugares.
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.split(' ')[1];

      if (!token) {
        console.warn(`[Socket] Conexão recusada: Sem token (ID: ${client.id})`);
        client.disconnect(); // Derruba a conexão
        return;
      }

      // Valida o token usando a mesma chave secreta do AuthModule
      const secret = this.configService.get<string>('JWT_SECRET');
      const payload = await this.jwtService.verifyAsync(token, { secret });

      // Se passou aqui, o usuário é legítimo!
      // Podemos até salvar o ID do usuário no socket para uso futuro
      client.data.user = payload;

      
      
      // Opcional: Colocar o usuário em uma "sala" com o ID dele para notificações privadas
      // client.join(payload.sub); 

    } catch (error) {
      console.error(`[Socket] Conexão recusada: Token inválido (ID: ${client.id})`);
      client.disconnect();
    }
  }
  // Quando o cliente desconectar, podemos logar ou limpar recursos se necessário
  handleDisconnect(client: Socket) {
    //console.log(`[Socket] Cliente desconectado: ${client.id}`);
  }

  // Método para emitir um novo evento de mensagem para um contato específico
  emitNewMessage(contactId: string, message: any) {
    //console.log(`[Socket] Emitindo 'message:new' para o contato: ${contactId}`);
    this.server.emit('message:new', { contactId, message });
  }

  // Método para emitir uma atualização de contato para um contato específico
  emitContactUpdate(contact: any) {
    //console.log(`[Socket] Emitindo 'contact.update' para: ${contact.id}`);
    this.server.emit('contact:update', contact);
  }
}