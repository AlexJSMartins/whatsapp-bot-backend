// backend/src/saas-plans/dto/create-saas-plan.dto.ts
import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";


export class CreateSaasPlanDto {

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    kiwifyProductId: string;

    @IsInt()
    @IsNotEmpty()
    durationDays: number;

    @IsNumber()
    @IsOptional()
    price?: number;

    @IsBoolean()
    @IsOptional()
    active?: boolean;

    @IsInt()
    @IsOptional() // Ou IsNotEmpty() se for obrigatório
    maxBots?: number;

    @IsBoolean()
    @IsOptional()
    hasAutomation?: boolean;
}

