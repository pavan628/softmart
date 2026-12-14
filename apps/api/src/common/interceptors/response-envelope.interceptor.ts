import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { ApiSuccessResponse } from '@softmart/contracts';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { RequestWithPrincipal } from '../decorators/current-user.decorator';

@Injectable()
export class ResponseEnvelopeInterceptor<T>
  implements NestInterceptor<T, ApiSuccessResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessResponse<T>> {
    const request = context.switchToHttp().getRequest<RequestWithPrincipal>();

    return next.handle().pipe(
      map((data) => ({
        success: true as const,
        data,
        requestId: request.requestId,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
