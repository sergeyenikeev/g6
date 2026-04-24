import {
  canonicalSegmentKey,
  cellCenter,
  manhattanDistance,
  pointInPolygon,
  pointKey,
  polygonArea,
  polygonPerimeter,
  samePoint,
} from './geometry';
import type { GridPoint, PreparedLevel, ValidationReason, ValidationResult } from './types';

export interface StepCheck {
  allowed: boolean;
  reason?: Exclude<
    ValidationReason,
    'missed-target' | 'contains-hazard' | 'empty' | 'too-loose' | 'missed-required-node' | 'missed-required-edge'
  >;
  closesLoop?: boolean;
}

export function isClosedContour(contour: GridPoint[]): boolean {
  const start = contour[0];
  const end = contour[contour.length - 1];
  return contour.length >= 4 && !!start && !!end && samePoint(start, end);
}

export function checkStep(contour: GridPoint[], next: GridPoint, level: PreparedLevel): StepCheck {
  if (isBlockedNode(next, level)) {
    return { allowed: false, reason: 'blocked-node' };
  }

  if (contour.length === 0) {
    return { allowed: true };
  }

  const last = contour[contour.length - 1];
  if (!last) {
    return { allowed: false, reason: 'invalid-step' };
  }
  if (manhattanDistance(last, next) !== 1) {
    return { allowed: false, reason: 'invalid-step' };
  }

  const segmentKey = canonicalSegmentKey({ from: last, to: next });
  const blocked = level.walls.some((wall) => canonicalSegmentKey(wall) === segmentKey);
  if (blocked) {
    return { allowed: false, reason: 'blocked-edge' };
  }

  const priorNodeIndex = contour.findIndex((point) => samePoint(point, next));
  if (priorNodeIndex >= 0) {
    const closesLoop = priorNodeIndex === 0 && contour.length >= 3;
    if (closesLoop) {
      return { allowed: true, closesLoop: true };
    }
    return { allowed: false, reason: 'self-touch' };
  }

  return { allowed: true };
}

export function isBlockedNode(node: GridPoint, level: PreparedLevel): boolean {
  const nodeKey = pointKey(node);
  return level.blockedNodes.some((blockedNode) => pointKey(blockedNode) === nodeKey);
}

export function validateContour(contour: GridPoint[], level: PreparedLevel): ValidationResult {
  if (contour.length === 0) {
    return makeInvalid('empty');
  }
  if (contour.length < 4 || !isClosedContour(contour)) {
    return makeInvalid('open');
  }

  const visitedSegments = new Set<string>();
  const visitedNodes = new Set<string>();

  for (let index = 0; index < contour.length - 1; index += 1) {
    const current = contour[index];
    const next = contour[index + 1];
    if (!current || !next) {
      return makeInvalid('invalid-step');
    }
    if (manhattanDistance(current, next) !== 1) {
      return makeInvalid('invalid-step');
    }

    const segmentKey = canonicalSegmentKey({ from: current, to: next });
    if (visitedSegments.has(segmentKey)) {
      return makeInvalid('self-touch');
    }
    visitedSegments.add(segmentKey);

    const blocked = level.walls.some((wall) => canonicalSegmentKey(wall) === segmentKey);
    if (blocked) {
      return makeInvalid('blocked-edge');
    }

    const currentKey = pointKey(current);
    if (index < contour.length - 2 && visitedNodes.has(currentKey)) {
      return makeInvalid('self-touch');
    }
    visitedNodes.add(currentKey);
  }

  const area = polygonArea(contour);
  const perimeter = polygonPerimeter(contour);
  if (area <= 0) {
    return makeInvalid('empty');
  }

  const containedTargets = level.targets.filter((target) => pointInPolygon(cellCenter(target), contour)).length;
  const containedHazards = level.hazards.filter((hazard) => pointInPolygon(cellCenter(hazard), contour)).length;
  const touchedBlockedNodes = contour.filter((node) => isBlockedNode(node, level)).length;
  const missedTargets = level.targets.length - containedTargets;
  const contourNodes = new Set(contour.map(pointKey));
  const missedRequiredNodes = level.requiredNodes.filter((node) => !contourNodes.has(pointKey(node))).length;
  const missedRequiredEdges = level.requiredEdges.filter((edge) => !visitedSegments.has(canonicalSegmentKey(edge))).length;

  if (missedTargets > 0) {
    return makeInvalid('missed-target', {
      area,
      perimeter,
      containedTargets,
      missedTargets,
      containedHazards,
      touchedBlockedNodes,
      missedRequiredNodes,
      missedRequiredEdges,
    });
  }

  if (containedHazards > 0) {
    return makeInvalid('contains-hazard', {
      area,
      perimeter,
      containedTargets,
      missedTargets,
      containedHazards,
      touchedBlockedNodes,
      missedRequiredNodes,
      missedRequiredEdges,
    });
  }

  if (touchedBlockedNodes > 0) {
    return makeInvalid('blocked-node', {
      area,
      perimeter,
      containedTargets,
      missedTargets,
      containedHazards,
      touchedBlockedNodes,
      missedRequiredNodes,
      missedRequiredEdges,
    });
  }

  if (missedRequiredNodes > 0) {
    return makeInvalid('missed-required-node', {
      area,
      perimeter,
      containedTargets,
      missedTargets,
      containedHazards,
      touchedBlockedNodes,
      missedRequiredNodes,
      missedRequiredEdges,
    });
  }

  if (missedRequiredEdges > 0) {
    return makeInvalid('missed-required-edge', {
      area,
      perimeter,
      containedTargets,
      missedTargets,
      containedHazards,
      touchedBlockedNodes,
      missedRequiredNodes,
      missedRequiredEdges,
    });
  }

  const extraArea = Math.max(0, area - level.idealArea);
  const extraPerimeter = Math.max(0, perimeter - level.idealPerimeter);

  if (
    level.precisionGoal &&
    (extraArea > level.precisionGoal.extraArea || extraPerimeter > level.precisionGoal.extraPerimeter)
  ) {
    return makeInvalid('too-loose', {
      area,
      perimeter,
      containedTargets,
      missedTargets,
      containedHazards,
      touchedBlockedNodes,
      missedRequiredNodes,
      missedRequiredEdges,
      extraArea,
      extraPerimeter,
    });
  }

  return {
    valid: true,
    containedTargets,
    missedTargets: 0,
    containedHazards: 0,
    touchedBlockedNodes: 0,
    missedRequiredNodes: 0,
    missedRequiredEdges: 0,
    area,
    perimeter,
    extraArea,
    extraPerimeter,
    medal: 'нет',
    score: 0,
  };
}

function makeInvalid(
  reason: ValidationReason,
  metrics?: Partial<Pick<
    ValidationResult,
    | 'area'
    | 'perimeter'
    | 'containedTargets'
    | 'missedTargets'
    | 'containedHazards'
    | 'touchedBlockedNodes'
    | 'missedRequiredNodes'
    | 'missedRequiredEdges'
    | 'extraArea'
    | 'extraPerimeter'
  >>,
): ValidationResult {
  return {
    valid: false,
    reason,
    containedTargets: metrics?.containedTargets ?? 0,
    missedTargets: metrics?.missedTargets ?? 0,
    containedHazards: metrics?.containedHazards ?? 0,
    touchedBlockedNodes: metrics?.touchedBlockedNodes ?? 0,
    missedRequiredNodes: metrics?.missedRequiredNodes ?? 0,
    missedRequiredEdges: metrics?.missedRequiredEdges ?? 0,
    area: metrics?.area ?? 0,
    perimeter: metrics?.perimeter ?? 0,
    extraArea: metrics?.extraArea ?? 0,
    extraPerimeter: metrics?.extraPerimeter ?? 0,
    medal: 'нет',
    score: 0,
  };
}
