import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsArray,
    ValidateNested,
    IsNumber,
    IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';

// Validação para cada passo do funil principal
class FunnelStepDto {
    @IsNumber()
    @IsNotEmpty()
    step: number;

    @IsString()
    @IsNotEmpty()
    type: 'text' | 'image' | 'video' | 'audio' | 'document';

    @IsString()
    @IsOptional()
    content?: string; // Texto ou URL da mídia

    @IsNumber()
    @IsOptional()
    delayBefore?: number;

    @IsNumber()
    @IsOptional()
    delayAfter?: number;

    // Campos opcionais específicos
    @IsString()
    @IsOptional()
    audio_url?: string;

    @IsString()
    @IsOptional()
    caption?: string;

    @IsString()
    @IsOptional()
    fileName?: string;

    @IsString()
    @IsOptional()
    text_fallback?: string;
}

// Validação para os gatilhos (Triggered Funnels)
class TriggeredFunnelDto {
    @IsString()
    @IsOptional()
    name?: string;

    @IsArray()
    @IsString({ each: true })
    trigger_keywords: string[];

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => FunnelStepDto)
    funnel: FunnelStepDto[];
}

export class CreateProductDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsString()
    @IsOptional()
    checkoutUrl?: string;

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    keywords?: string[];

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    benefits?: string[];

    // O Funil Principal (Array de passos)
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => FunnelStepDto)
    @IsOptional()
    salesFunnel?: FunnelStepDto[];

    // Os Gatilhos Extras
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => TriggeredFunnelDto)
    @IsOptional()
    triggeredFunnels?: TriggeredFunnelDto[];

    // ID do Tenant (Obrigatório para saber de quem é o produto)
    @IsUUID()
    @IsNotEmpty()
    tenantId: string;
}