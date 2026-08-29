import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class StorageService {

  private readonly s3Client: S3Client;
  private readonly r2BucketName: string;
  private readonly r2PublicUrlBase: string;

  constructor(private configService: ConfigService) {
    const accountId = this.configService.get<string>('R2_ACCOUNT_ID')?.trim();
    const accessKeyId = this.configService.get<string>('R2_ACCESS_KEY_ID')?.trim();
    const secretAccessKey = this.configService.get<string>('R2_SECRET_ACCESS_KEY')?.trim();
    const bucketName = this.configService.get<string>('R2_BUCKET_NAME')?.trim();
    const publicUrl = this.configService.get<string>('R2_PUBLIC_URL')?.trim();

    if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicUrl) {
      throw new InternalServerErrorException(
        'As variáveis de ambiente do Cloudflare R2 (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL) não estão configuradas.',
      );
    }

    this.r2BucketName = bucketName;
    this.r2PublicUrlBase = publicUrl;

    // CORREÇÃO: Limpa a URL se o usuário tiver colado o link inteiro do painel do Cloudflare
    let finalEndpoint = accountId;
    if (!accountId.startsWith('http')) {
      finalEndpoint = `https://${accountId}.r2.cloudflarestorage.com`;
    }

    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: finalEndpoint,
      credentials: {
        accessKeyId: accessKeyId,
        secretAccessKey: secretAccessKey,
      },
      forcePathStyle: true,
    });
  }

  /**
   * Faz o upload de um arquivo para o Cloudflare R2, retorna a URL pública,
   * e agenda a exclusão do arquivo.
   */
  async uploadFile(
    file: Express.Multer.File,
  ): Promise<string> {
    const uniqueFileName = `${uuidv4()}-${file.originalname.replace(/\s/g, '_')}`;
    const key = uniqueFileName;
    const publicUrl = `${this.r2PublicUrlBase}/${uniqueFileName}`;

    try {
      const uploadCommand = new PutObjectCommand({
        Bucket: this.r2BucketName,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      });

      await this.s3Client.send(uploadCommand);

      const VINTE_DIAS_EM_MS = 20 * 24 * 60 * 60 * 1000;
      setTimeout(() => {
        this.deleteFile(key);
      }, VINTE_DIAS_EM_MS);

      return publicUrl;
    } catch (err) {
      console.error('Erro no upload para Cloudflare R2:', err);
      throw new Error('Falha no upload do arquivo para o Cloudflare R2.');
    }
  }

  /**
   * Deleta um arquivo específico do Cloudflare R2.
   */
  private async deleteFile(key: string) {
    try {
      const deleteCommand = new DeleteObjectCommand({
        Bucket: this.r2BucketName,
        Key: key,
      });

      await this.s3Client.send(deleteCommand);
    } catch (err) {
      console.error(`[AUTO-DELETE] Falha ao excluir o arquivo ${key} do Cloudflare R2:`, err);
    }
  }
}