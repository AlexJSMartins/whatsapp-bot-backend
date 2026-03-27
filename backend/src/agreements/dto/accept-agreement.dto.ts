import { IsString, IsNotEmpty } from 'class-validator';

export class AcceptAgreementDto {
  @IsString()
  @IsNotEmpty()
  documentType: string; // Ex: 'TERMS_AND_PRIVACY'

  @IsString()
  @IsNotEmpty()
  documentVersion: string; // Ex: 'v1.0 - 13/02/2026'
}