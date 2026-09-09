// backend/src/utils/gemini/gemini.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenerativeAI, Content, Part } from '@google/generative-ai';
import { MessagePart } from '../bot.types';

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  // Este método é responsável por enviar uma mensagem para o modelo Gemini e obter a resposta
  async getGeminiResponse(
    systemPrompt: string,
    history: Content[],
    newUserMessage: MessagePart,
    geminiApiKey: string,
  ): Promise<string> {
    if (!geminiApiKey) {
      this.logger.error('Chave de API do Gemini não fornecida para este tenant.');
      return '';
    }

    // Inicializa o cliente do Gemini com a chave de API
    const genAI = new GoogleGenerativeAI(geminiApiKey);

    // Função auxiliar para inicializar o chat (para não repetir código no fallback)
    const initChat = (modelName: string) => {
      const model = genAI.getGenerativeModel({ model: modelName });
      return model.startChat({
        history: [
          { role: 'user', parts: [{ text: systemPrompt }] },
          {
            role: 'model',
            parts: [{ text: 'Entendido. Estou pronto para ajudar seguindo essas regras.' }],
          },
          ...history,
        ],
      });
    };

    const userParts: Part[] = [];

    if (
      // Se a nova mensagem do usuário for um áudio, tentamos enviar o áudio em Base64 para o Gemini
      newUserMessage.type === 'audio' &&
      newUserMessage.rawData &&
      newUserMessage.mimeType
    ) {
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
      // Fallback: Se for texto ou se o áudio falhou no upload (rawData está vazio), envia como texto normal
      userParts.push({ text: newUserMessage.text });
    }

    // =================================================================
    //  SISTEMA DE FALLBACK AUTOMÁTICO (CASCATA DE MODELOS)
    // =================================================================
    // Coloquei o 2.5-flash primeiro por ser o mais rápido, estável e livre de bugs no momento
    const modelosParaTestar = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-3.5-flash', 'gemini-3.5-pro', 'gemini-3.6-flash'];
    let ultimoErro: any = null;

    for (const modelo of modelosParaTestar) {
      try {
        const chat = initChat(modelo);
        const result = await chat.sendMessage(userParts);

        // Se deu certo no modelo atual, retorna e interrompe o loop
        return result.response.text();

      } catch (error: any) {
        ultimoErro = error;

        // SE O ERRO FOR: 503 (Indisponível), 429 (Cota) OU 404 (Modelo Removido/Alterado)
        if (error.status === 503 || error.status === 429 || error.status === 404) {
          this.logger.warn(`⚠️ Modelo ${modelo} recusou a requisição (Erro ${error.status}). Pulando para o próximo...`);
          continue;
        }

        // Se for erro grave (ex: Chave de API inválida 400/403)
        this.logger.error(`❌ Erro fatal de API no modelo ${modelo}:`, error);
        throw error;
      }
    }

    // Se o loop terminou e nenhum modelo funcionou, joga o erro para o BullMQ
    this.logger.error('❌ Todos os modelos de fallback falharam devido à instabilidade do Google.');
    throw ultimoErro;
  }
}