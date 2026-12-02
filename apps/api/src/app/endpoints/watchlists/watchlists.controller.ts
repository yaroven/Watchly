import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseInterceptors,
} from "@nestjs/common";
import {
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { type Locale } from "../../../common/locale.const";
import { VaryAcceptLanguageInterceptor } from "../../../common/utils/vary-accept-language.interceptor";
import { Auth } from "../../../decorators/auth.decorator";
import { CurrentUserId } from "../../../decorators/current-user-id.decorator";
import { RequestLocale } from "../../../decorators/request-locale.decorator";
import { TitleExistsPipe } from "../../../services/title/utils/title-exists.pipe";
import { PaginatedQueryDto } from "../../dto/paginated-query.dto";
import { Paginated, PaginatedResponseOf } from "../../dto/paginated-response-of.util";
import { TitleEngagementDto } from "../titles/dto/response/title-engagement.dto";
import { WatchlistTitleResponseDto } from "./dto/response/watchlist-title-response.dto";
import { WatchlistsService } from "./watchlists.service";

@ApiTags("watchlist")
@ApiHeader({
  name: "Accept-Language",
  required: false,
  description:
    "Language of title names and descriptions (en, uk); English when absent or unsupported",
})
@UseInterceptors(VaryAcceptLanguageInterceptor)
@Controller("watchlist")
export class WatchlistsController {
  constructor(private readonly watchlistsService: WatchlistsService) {}

  @ApiOperation({
    summary: "List the titles on your watchlist",
    description: "Newest addition first. Not sortable or filterable — page and limit only.",
  })
  @ApiOkResponse({ type: PaginatedResponseOf(WatchlistTitleResponseDto) })
  @ApiUnauthorizedResponse({ description: "Not signed in" })
  @Auth()
  @Get()
  findAll(
    @Query() query: PaginatedQueryDto,
    @RequestLocale() locale: Locale,
    @CurrentUserId() userId: string,
  ): Promise<Paginated<WatchlistTitleResponseDto>> {
    return this.watchlistsService.findAll(userId, query, locale);
  }

  @ApiOperation({ summary: "Put a title on your watchlist" })
  @ApiParam({ name: "titleId", format: "uuid" })
  @ApiOkResponse({ type: TitleEngagementDto })
  @ApiUnauthorizedResponse({ description: "Not signed in" })
  @ApiNotFoundResponse({ description: "Title not found" })
  @Auth()
  @HttpCode(HttpStatus.OK)
  @Post(":titleId")
  add(
    @Param("titleId", ParseUUIDPipe, TitleExistsPipe) titleId: string,
    @CurrentUserId() userId: string,
  ): Promise<TitleEngagementDto> {
    return this.watchlistsService.add(titleId, userId);
  }

  @ApiOperation({ summary: "Take a title off your watchlist" })
  @ApiParam({ name: "titleId", format: "uuid" })
  @ApiOkResponse({ type: TitleEngagementDto })
  @ApiUnauthorizedResponse({ description: "Not signed in" })
  @ApiNotFoundResponse({ description: "Title not found" })
  @Auth()
  @Delete(":titleId")
  remove(
    @Param("titleId", ParseUUIDPipe, TitleExistsPipe) titleId: string,
    @CurrentUserId() userId: string,
  ): Promise<TitleEngagementDto> {
    return this.watchlistsService.remove(titleId, userId);
  }
}
