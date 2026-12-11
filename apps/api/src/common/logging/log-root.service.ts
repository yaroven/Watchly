import { Injectable } from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";
import { setLogRoot } from "./log-root.util";

@Injectable()
export class LogRootService {
  constructor(logger: PinoLogger) {
    setLogRoot(logger.logger);
  }
}
