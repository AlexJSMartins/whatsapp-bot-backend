import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Module({
    providers: [PrismaService], // Declara o serviço...
    exports: [PrismaService], // ...e "exporta" ele para outros módulos usarem
})
export class PrismaModule {}
