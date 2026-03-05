// src/contact/dto/import-contacts.dto.ts
import { IsString, IsNotEmpty, IsArray, IsOptional } from 'class-validator';

class ContactImportItem {
  @IsString()
  @IsNotEmpty()
  waId: string;

  @IsString()
  @IsOptional()
  name?: string;
}

export class ImportContactsDto {
  @IsArray()
  @IsNotEmpty()
  contacts: ContactImportItem[];

  @IsString()
  @IsNotEmpty()
  listName: string; // O nome da lista que se tornará uma TAG
}