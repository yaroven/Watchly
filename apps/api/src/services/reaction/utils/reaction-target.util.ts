import { NotFoundException } from "@nestjs/common";
import { ReactionArc } from "../enums/reaction-arc.enum";
import { ArcForeignKey, ReactionTarget } from "../reaction.types";

interface ArcSpec {
  key: ArcForeignKey;
  segment: string;
  label: string;
}

const ARCS = {
  [ReactionArc.TITLE]: { key: "titleId", segment: "titles", label: "Title" },
  [ReactionArc.COMMENT]: { key: "commentId", segment: "comments", label: "Comment" },
} as const satisfies Record<ReactionArc, ArcSpec>;

export const REACTION_ARCS: ReactionArc[] = Object.values(ReactionArc);

export const REACTABLE_SEGMENTS: string[] = REACTION_ARCS.map((arc) => ARCS[arc].segment);

export const arcKey = (arc: ReactionArc): ArcForeignKey => ARCS[arc].key;

export const arcLabel = (arc: ReactionArc): string => ARCS[arc].label;

export const arcOfSegment = (segment: string): ReactionArc | undefined =>
  REACTION_ARCS.find((arc) => ARCS[arc].segment === segment);

export const arcOf = (target: ReactionTarget): ReactionArc => {
  const arc = REACTION_ARCS.find((candidate) => arcKey(candidate) in target);

  if (!arc) throw new Error(`A reaction target names no arc: ${JSON.stringify(target)}`);

  return arc;
};

export const targetOf = (arc: ReactionArc, subjectId: string): ReactionTarget =>
  ({ [arcKey(arc)]: subjectId }) as ReactionTarget;

export const subjectIdOf = (target: ReactionTarget): string =>
  (target as Record<ArcForeignKey, string>)[arcKey(arcOf(target))];

export const titleTarget = (titleId: string): ReactionTarget =>
  targetOf(ReactionArc.TITLE, titleId);

export const commentTarget = (commentId: string): ReactionTarget =>
  targetOf(ReactionArc.COMMENT, commentId);

export const subjectNotFound = (target: ReactionTarget): NotFoundException =>
  new NotFoundException(`${arcLabel(arcOf(target))} with id ${subjectIdOf(target)} not found`);
