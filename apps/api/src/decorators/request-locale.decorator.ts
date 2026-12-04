import { Locale } from "@common/locale.const";
import { negotiateLocale } from "@common/utils/locale.util";
import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { Request } from "express";

export const requestLocaleFactory = (_data: unknown, context: ExecutionContext): Locale =>
  negotiateLocale(context.switchToHttp().getRequest<Request>().headers["accept-language"]);

export const RequestLocale = createParamDecorator(requestLocaleFactory);
