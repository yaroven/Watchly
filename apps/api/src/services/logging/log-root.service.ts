import { setLogRoot } from "@common/utils/log-root.util";
import { Injectable } from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";

@Injectable()
export class LogRootService {
  constructor(logger: PinoLogger) {
    setLogRoot(logger.logger);
  }
}
