// src/services/storage.service.ts (VERSÃO FINAL COM AUTO-DELETE)

import * as ftp from 'basic-ftp';
import { v4 as uuidv4 } from 'uuid';
import { Readable } from 'stream';

// Configurações do SFTP para HostGator
const config = {
  host: process.env.HG_HOST,
  port: parseInt(process.env.HG_PORT || '21', 10),
  user: process.env.HG_USER,
  password: process.env.HG_PASSWORD,
  secure: true,
};

//  Deleta um arquivo específico do servidor FTP.
async function deleteFileFromHostGator(remotePath: string) {
  const client = new ftp.Client();
  try {
    await client.access(config);
    await client.remove(remotePath);
    console.log(`[AUTO-DELETE] Arquivo ${remotePath} excluído com sucesso após 5 minutos.`);
  } catch (err) {
    console.error(`[AUTO-DELETE] Falha ao excluir o arquivo ${remotePath}:`, err);
  } finally {
    if (!client.closed) {
      client.close();
    }
  }
}

/**
 * Faz o upload de um arquivo para a Hospedagem, retorna a URL pública,
 * e agenda a exclusão do arquivo para 30 dias depois.
 */
export const uploadFileToHostGator = async (file: Express.Multer.File): Promise<string> => {
  const client = new ftp.Client();
  client.ftp.verbose = true;

  const uniqueFileName = `${uuidv4()}-${file.originalname.replace(/\s/g, '_')}`;
  const remotePath = `/${uniqueFileName}`; // Assumindo que o usuário está restrito à pasta /public_html/uploads
  const publicUrl = `${process.env.HG_PUBLIC_URL}/${uniqueFileName}`;

  try {
    await client.access(config);
    console.log(`Conectado com sucesso via FTPS a ${process.env.HG_HOST}`);

    const readableStream = Readable.from(file.buffer);
    await client.uploadFrom(readableStream, remotePath);
    console.log(`Arquivo enviado com sucesso para: ${remotePath}`);

    // AGENDAMENTO DA EXCLUSÃO
    // O tempo é em milissegundos (20 dias * 24 horas * 60 minutos * 60 segundos * 1000 ms)
    // O node tem um limite de tempo para setTimeout de 2147483647 ms, 20 dias está dentro do limite.
    const VINTE_DIAS_EM_MS = 20 * 24 * 60 * 60 * 1000; // 20 dias
    setTimeout(() => {
      deleteFileFromHostGator(remotePath);
    }, VINTE_DIAS_EM_MS);

    console.log(`Exclusão do arquivo ${remotePath} agendada para daqui a 20 dias.`);

    return publicUrl;

  } catch (err) {
    console.error('Erro no upload via FTPS:', err);
    throw new Error('Falha no upload do arquivo para o servidor de hospedagem.');
  } finally {
    if (!client.closed) {
      client.close();
    }
  }
};