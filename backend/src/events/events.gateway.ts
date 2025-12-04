import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';


import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*', // Permite conexões de qualquer front-end (ex: http://localhost:5173)
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`[Socket] Cliente conectado: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`[Socket] Cliente desconectado: ${client.id}`);
  }

  /**
   * Esta é a função que chama uma nova mensagem
   * para todos os painéis conectados.
   */
  emitNewMessage(contactId: string, message: any) {
    console.log(`[Socket] Emitindo 'newMessage' para o contato: ${contactId}`);
    // O 'evento' se chama 'newMessage'. O front-end vai ouvir por esse nome.
    this.server.emit('newMessage', { contactId, message });
  }

  /**
   * Esta função avisa o front-end que um contato foi
   * atualizado (ex: bot pausado).
   */
  emitContactUpdate(contact: any) {
    console.log(`[Socket] Emitindo 'contactUpdate' para: ${contact.id}`);
    this.server.emit('contactUpdate', contact);
  }
}