// backend/src/utils/storage/storage.service.ts
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config'; 
import * as ftp from 'basic-ftp';
import { v4 as uuidv4 } from 'uuid';
import { Readable } from 'stream';

@Injectable()
export class StorageService {
  
  // 2. Crie uma propriedade privada para a configuração do FTP
  private readonly ftpConfig: ftp.AccessOptions;
  private readonly publicUrlBase: string;

  // 3. Injete o ConfigService no construtor
  constructor(private configService: ConfigService) {
    // 4. Carregue as variáveis de ambiente AQUI
    const host = this.configService.get<string>('HG_HOST');
    const port = parseInt(this.configService.get<string>('HG_PORT') || '21', 10);
    const user = this.configService.get<string>('HG_USER');
    const password = this.configService.get<string>('HG_PASSWORD');
    const url = this.configService.get<string>('HG_PUBLIC_URL');
    // 1. Verificação "Fail-Fast"
    if (!host || !user || !password || !url) {
      throw new InternalServerErrorException(
        'As variáveis de ambiente do Storage (HG_HOST, HG_USER, HG_PASSWORD, HG_PUBLIC_URL) não estão configuradas.',
      );
    }

    // 2. Agora o TypeScript sabe que eles são 'string'
    this.ftpConfig = {
      host,
      port,
      user,
      password,
      secure: true,
    };
    
    // 3. O 'url' aqui também é 100% 'string'
    this.publicUrlBase = url;
  }
  /**
   * Faz o upload de um arquivo para a Hospedagem, retorna a URL pública,
   * e agenda a exclusão do arquivo.
   */
  // 5. A função vira um MÉTODO PÚBLICO da classe
  async uploadFileToHostGator(
    file: Express.Multer.File,
  ): Promise<string> {
    const client = new ftp.Client();
    client.ftp.verbose = true;

    const uniqueFileName = `${uuidv4()}-${file.originalname.replace(/\s/g, '_')}`;
    const remotePath = `/${uniqueFileName}`;
    const publicUrl = `${this.publicUrlBase}/${uniqueFileName}`;

    try {
      // 6. Usa a config da classe para se conectar
      await client.access(this.ftpConfig); // 6. Usa a config da classe
      //console.log(`Conectado com sucesso via FTPS a ${this.ftpConfig.host}`);

      // O 'file.buffer' é um Buffer do Node.js, e o 'Readable.from' converte ele em um Readable Stream, que é o que o 'basic-ftp' espera para uploads.
      const readableStream = Readable.from(file.buffer);
      // O 'remotePath' é o caminho completo onde o arquivo será salvo no servidor FTP. Ele deve incluir o nome do arquivo.
      await client.uploadFrom(readableStream, remotePath);
      //console.log(`Arquivo enviado com sucesso para: ${remotePath}`);

      // AGENDAMENTO DA EXCLUSÃO
      const VINTE_DIAS_EM_MS = 20 * 24 * 60 * 60 * 1000; // 20 dias em milissegundos
      setTimeout(() => {
        // 7. Agora o 'this' funciona, pois estamos dentro de um método de classe
        this.deleteFileFromHostGator(remotePath);
      }, VINTE_DIAS_EM_MS);

      //console.log(`Exclusão do arquivo ${remotePath} agendada para daqui a 20 dias.`);

      return publicUrl;
    } catch (err) {
      console.error('Erro no upload via FTPS:', err);
      throw new Error('Falha no upload do arquivo para o servidor de hospedagem.');
    } finally {
      if (!client.closed) {
        client.close();
      }
    }
  }

  /**
   * Deleta um arquivo específico do servidor FTP.
   * (Esta função vira um método PRIVADO, pois só é usada aqui dentro)
   */
  private async deleteFileFromHostGator(remotePath: string) {
    const client = new ftp.Client();
    try {
      await client.access(this.ftpConfig); // 8. Usa a config da classe
      
      await client.remove(remotePath);
      /* console.log(
        `[AUTO-DELETE] Arquivo ${remotePath} excluído com sucesso.`,
      ); */
    } catch (err) {
      console.error(`[AUTO-DELETE] Falha ao excluir o arquivo ${remotePath}:`, err);
    } finally {
      if (!client.closed) {
        client.close();
      }
    }
  }
}