// backend/src/auth/decorators/current-user.decorator.ts

import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUser } from '../interfaces/auth-user.interface';
// O decorator @CurrentUser() é usado para injetar o usuário autenticado na rota.
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as AuthUser;

    // Se passarmos um campo específico (ex: @CurrentUser('tenantId')), ele retorna só o campo.
    // Se não passarmos nada, retorna o objeto inteiro.
    return data ? user?.[data] : user;
  },
);