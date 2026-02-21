// backend/src/utils/gemini/gemini.service.ts
import { Injectable } from '@nestjs/common';
import { GoogleGenerativeAI, Content, Part } from '@google/generative-ai';

import { MessagePart } from '../bot.types';

@Injectable()
export class GeminiService {
  // Este método é responsável por enviar uma mensagem para o modelo Gemini e obter a resposta
  async getGeminiResponse(
    systemPrompt: string,
    history: Content[],
    newUserMessage: MessagePart,
    geminiApiKey: string,
  ): Promise<string> {
    if (!geminiApiKey) {
      console.error('Chave de API do Gemini não fornecida para este tenant.');
      return '';
    }

    try {
      // Inicializa o cliente do Gemini com a chave de API
      const genAI = new GoogleGenerativeAI(geminiApiKey);
      //
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' }); // Recomendo usar 'gemini-1.5-flash' se '2.5' não existir
      // Inicia o chat com o prompt do sistema como a primeira instrução
      const chat = model.startChat({
        history: [
          { role: 'user', parts: [{ text: systemPrompt }] },
          {
            role: 'model',
            parts: [
              {
                text: 'Entendido. Estou pronto para ajudar seguindo essas regras.',
              },
            ],
          },
          ...history,
        ],
      });

      const userParts: Part[] = [];

      if (
        // Se a nova mensagem do usuário for um áudio, tentamos enviar o áudio em Base64 para o Gemini
        newUserMessage.type === 'audio' &&
        newUserMessage.rawData &&
        newUserMessage.mimeType
      ) {
        
        // Descomente o log abaixo para depurar o envio de áudio
        /* console.log(
          `[Gemini] Enviando áudio (MimeType: ${newUserMessage.mimeType})...`,
        ); */


        // 1. Adiciona o áudio em Base64
        userParts.push({
          inlineData: {
            mimeType: newUserMessage.mimeType,
            data: newUserMessage.rawData,
          },
        });
        // 2. Adiciona um prompt de texto para guiar o Gemini
        userParts.push({
          text: '(O usuário enviou o áudio acima. Responda diretamente ao conteúdo dele, sem precisar transcrevê-lo. Forneça uma resposta completa com base no que foi dito.)',
        });
      } else {
        
        //console.log(`[Gemini] Enviando texto: "${newUserMessage.text}"`);
        // Fallback: Se for texto ou se o áudio falhou no upload (rawData está vazio), envia como texto normal
        userParts.push({ text: newUserMessage.text });
      }

      // Envia a mensagem do usuário para o Gemini e aguarda a resposta
      const result = await chat.sendMessage(userParts);
      // Extrai o texto da resposta do Gemini
      const response = result.response;
      
      return response.text();
    } catch (error) {
      console.error('Erro na comunicação com o Gemini:', error);
      return '';
    }
  }
}