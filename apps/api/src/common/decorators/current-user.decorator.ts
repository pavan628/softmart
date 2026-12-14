import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedPrincipal } from '@softmart/contracts';
import { Request } from 'express';

export interface RequestWithPrincipal extends Request {
  principal?: AuthenticatedPrincipal;
  requestId?: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedPrincipal | undefined => {
    const request = ctx.switchToHttp().getRequest<RequestWithPrincipal>();
    return request.principal;
  },
);
