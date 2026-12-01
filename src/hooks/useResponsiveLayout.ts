import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { Breakpoints } from '../constants/theme';

export type LayoutTier =
  | 'compact-mobile'
  | 'large-mobile'
  | 'tablet-portrait'
  | 'tablet-landscape'
  | 'desktop';

export interface ResponsiveLayoutInfo {
  width: number;
  height: number;
  tier: LayoutTier;
  isLandscape: boolean;
  isMobile: boolean;
  isCompactMobile: boolean;
  isLargeMobile: boolean;
  isTabletPortrait: boolean;
  isTabletLandscape: boolean;
  isDesktop: boolean;
  isSplitLayout: boolean;
  featureColumns: 1 | 2;
  /** Scales smoothly across tiers while staying readable */
  fluidScale: number;
}

export function useResponsiveLayout(): ResponsiveLayoutInfo {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const isLandscape = width > height;

    let tier: LayoutTier;
    if (width <= Breakpoints.compactMobileMax) {
      tier = 'compact-mobile';
    } else if (width <= Breakpoints.largeMobileMax) {
      tier = 'large-mobile';
    } else if (width <= Breakpoints.tabletPortraitMax) {
      tier = 'tablet-portrait';
    } else if (width <= Breakpoints.tabletLandscapeMax) {
      tier = 'tablet-landscape';
    } else {
      tier = 'desktop';
    }

    const isCompactMobile = tier === 'compact-mobile';
    const isLargeMobile = tier === 'large-mobile';
    const isMobile = isCompactMobile || isLargeMobile;
    const isTabletPortrait = tier === 'tablet-portrait';
    const isTabletLandscape = tier === 'tablet-landscape';
    const isDesktop = tier === 'desktop';

    // Split two-column experience for tablet landscape (1024-1365) and desktop (1366+)
    const isSplitLayout = isTabletLandscape || isDesktop;

    // On compact mobile (< 420px), switch feature cards to single-column so labels never feel cramped;
    // on >= 420px (including large mobile 480-767, tablet portrait, tablet landscape, desktop), use 2x2 grid.
    const featureColumns: 1 | 2 = width < 420 ? 1 : 2;

    const fluidScale = isCompactMobile
      ? 0.88
      : isLargeMobile
        ? 0.94
        : isTabletPortrait
          ? 1
          : isTabletLandscape
            ? 1.04
            : 1.1;

    return {
      width,
      height,
      tier,
      isLandscape,
      isMobile,
      isCompactMobile,
      isLargeMobile,
      isTabletPortrait,
      isTabletLandscape,
      isDesktop,
      isSplitLayout,
      featureColumns,
      fluidScale,
    };
  }, [width, height]);
}
