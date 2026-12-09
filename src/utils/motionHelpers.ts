export type DrillDirection = 'forward' | 'back' | 'none';

export interface RectHorizontal {
  left: number;
  width: number;
}

export interface SlidingIndicatorStyle {
  x: number;
  width: number;
  visible: boolean;
}

/**
 * Determine iOS/Android-style directional slide transition when drilling
 * between hierarchy depths (e.g. Hub -> Sub-section -> Detail, or Back).
 */
export function getDrillDirection(
  prevDepth: number,
  nextDepth: number
): DrillDirection {
  if (!Number.isFinite(prevDepth) || !Number.isFinite(nextDepth)) return 'none';
  if (nextDepth > prevDepth) return 'forward';
  if (nextDepth < prevDepth) return 'back';
  return 'none';
}

/**
 * Map Film Studio routes & sub-views to consistent hierarchy depths so
 * navigation knows whether the user is drilling deeper or stepping back.
 */
export function getRouteDepth(
  activeView: string,
  subKey?: string | null
): number {
  switch (activeView) {
    case 'home':
    case 'projects':
    case 'global-tasks':
    case 'chats':
    case 'bin':
      return 0;
    case 'settings':
      return subKey ? 1 : 0;
    case 'detail':
      return 1;
    case 'screenplay-list':
    case 'module-workspace':
      return 2;
    case 'screenplay-editor':
      return 3;
    default:
      return 0;
  }
}

/**
 * Compute GPU-friendly translateX & width for a sliding active tab indicator
 * relative to its scrollable tab strip container.
 */
export function computeSlidingIndicator(
  containerRect: RectHorizontal | null,
  itemRect: RectHorizontal | null,
  scrollLeft = 0
): SlidingIndicatorStyle {
  if (
    !containerRect ||
    !itemRect ||
    !Number.isFinite(containerRect.left) ||
    !Number.isFinite(itemRect.left) ||
    !Number.isFinite(itemRect.width) ||
    itemRect.width <= 0
  ) {
    return { x: 0, width: 0, visible: false };
  }
  const safeScrollLeft = Number.isFinite(scrollLeft) ? scrollLeft : 0;
  const x = Math.max(0, Math.round(itemRect.left - containerRect.left + safeScrollLeft));
  const width = Math.max(0, Math.round(itemRect.width));
  return { x, width, visible: width > 0 };
}

/**
 * Capped entrance stagger delay so lists feel responsive without delaying
 * items below the fold. Items beyond `maxItems` get 0ms delay.
 */
export function getCappedStaggerDelayMs(
  index: number,
  stepMs = 24,
  maxItems = 6
): number {
  if (!Number.isFinite(index) || index < 0) return 0;
  if (index >= maxItems) return 0;
  const safeStep = Math.max(0, Math.min(stepMs, 50));
  return Math.round(index * safeStep);
}

/**
 * Combine the in-app Account Settings toggle with the OS prefers-reduced-motion
 * accessibility preference.
 */
export function shouldAnimate(
  animationsEnabled: boolean,
  prefersReducedMotion: boolean
): boolean {
  return Boolean(animationsEnabled) && !Boolean(prefersReducedMotion);
}
