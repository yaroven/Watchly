import { Body, Controller, Delete, Param, ParseUUIDPipe, Put } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Auth } from "../../../decorators/auth.decorator";
import { CurrentUserId } from "../../../decorators/current-user-id.decorator";
import { RequireFeature } from "../../../decorators/require-feature.decorator";
import { ReactionArc } from "../../../services/reaction/enums/reaction-arc.enum";
import { ReactionService } from "../../../services/reaction/reaction.service";
import { ReactableArcPipe } from "../../../services/reaction/utils/reactable-arc.pipe";
import {
  REACTABLE_SEGMENTS,
  targetOf,
} from "../../../services/reaction/utils/reaction-target.const";
import { ReactDto } from "./dto/request/react.dto";
import { ReactionResultDto } from "./dto/response/reaction-result.dto";

@ApiTags("reactions")
@RequireFeature("reactions")
@Controller("reactions")
export class ReactionsController {
  constructor(private readonly reactions: ReactionService) {}

  @ApiOperation({
    summary: "Set your vote on anything that can carry a reaction",
    description:
      "Absolute, not a toggle: the vote you send is the vote you end up holding, and sending the same one twice changes nothing the second time. Withdraw with DELETE. `myReaction` is exact and stored by the time this answers; the counts are the subject's as of the last recount plus this call's own change, so the caller sees their own vote immediately and other viewers see it in the counts within a couple of seconds.",
  })
  @ApiParam({ name: "entityType", enum: REACTABLE_SEGMENTS })
  @ApiParam({ name: "entityId", format: "uuid" })
  @ApiOkResponse({ type: ReactionResultDto })
  @ApiBadRequestResponse({ description: "Not a kind that can carry reactions" })
  @ApiUnauthorizedResponse({ description: "Not signed in" })
  @ApiNotFoundResponse({ description: "Subject not found" })
  @Auth()
  @Put(":entityType/:entityId")
  async setVote(
    @Param("entityType", ReactableArcPipe) arc: ReactionArc,
    @Param("entityId", ParseUUIDPipe) entityId: string,
    @Body() { type }: ReactDto,
    @CurrentUserId() userId: string,
  ): Promise<ReactionResultDto> {
    return this.reactions.setVote(targetOf(arc, entityId), userId, type);
  }

  @ApiOperation({
    summary: "Withdraw your vote",
    description: "Idempotent: withdrawing a vote you do not hold is not an error.",
  })
  @ApiParam({ name: "entityType", enum: REACTABLE_SEGMENTS })
  @ApiParam({ name: "entityId", format: "uuid" })
  @ApiOkResponse({ type: ReactionResultDto })
  @ApiBadRequestResponse({ description: "Not a kind that can carry reactions" })
  @ApiUnauthorizedResponse({ description: "Not signed in" })
  @ApiNotFoundResponse({ description: "Subject not found" })
  @Auth()
  @Delete(":entityType/:entityId")
  async clearVote(
    @Param("entityType", ReactableArcPipe) arc: ReactionArc,
    @Param("entityId", ParseUUIDPipe) entityId: string,
    @CurrentUserId() userId: string,
  ): Promise<ReactionResultDto> {
    return this.reactions.clearVote(targetOf(arc, entityId), userId);
  }
}
