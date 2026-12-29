import { Paginated, PaginatedResponseOf } from "@app/dto/paginated-response-of.util";
import { Filter, Sorting } from "@common/pagination/pagination.types";
import { FilteringParams } from "@decorators/filtering-params.decorator";
import { AdminOnly } from "@decorators/roles.decorator";
import { SortingParams } from "@decorators/sorting-params.decorator";
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiAcceptedResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";
import { EmailService } from "@services/email/email.service";
import { GetAllEmailDto } from "./dto/request/get-all-email.dto";
import { EmailResponseDto } from "./dto/response/email-response.dto";

@ApiTags("emails")
@Controller("emails")
export class EmailsController {
  constructor(private readonly emailService: EmailService) {}

  @ApiOperation({
    summary: "List outgoing emails with filter, sort, and pagination",
    description:
      "`filter` (repeatable): `property:rule:value`. Filterable: status, type, userId. `sort`: `property:direction`. Sortable: createdAt.",
  })
  @ApiOkResponse({ type: PaginatedResponseOf(EmailResponseDto) })
  @AdminOnly()
  @Get()
  findAll(
    @Query() query: GetAllEmailDto,
    @SortingParams(["createdAt"]) sort?: Sorting,
    @FilteringParams(["status", "type", "userId"]) filters?: Filter[],
  ): Promise<Paginated<EmailResponseDto>> {
    return this.emailService.findAll(query, sort, filters);
  }

  @ApiOperation({ summary: "Queue a failed email again" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiAcceptedResponse()
  @ApiNotFoundResponse({ description: "Email not found" })
  @ApiConflictResponse({ description: "The email has not failed" })
  @AdminOnly()
  @HttpCode(HttpStatus.ACCEPTED)
  @Post(":id/retry")
  retry(@Param("id", ParseUUIDPipe) id: string): Promise<void> {
    return this.emailService.retry(id);
  }
}
