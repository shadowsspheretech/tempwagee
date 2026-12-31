import { useWindowDimensions } from 'react-native';

export const BREAKPOINTS = { tablet: 768, desktop: 1100 } as const;

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

/** Drives the responsive layout: one codebase, three widths. */
export function useBreakpoint() {
  const { width } = useWindowDimensions();

  const breakpoint: Breakpoint =
    width >= BREAKPOINTS.desktop ? 'desktop' : width >= BREAKPOINTS.tablet ? 'tablet' : 'mobile';

  return {
    width,
    breakpoint,
    isMobile: breakpoint === 'mobile',
    isTablet: breakpoint === 'tablet',
    isDesktop: breakpoint === 'desktop',
    /** True once there is room for a persistent sidebar. */
    isWide: width >= BREAKPOINTS.tablet,
    /** Columns for card grids. */
    columns: breakpoint === 'desktop' ? 3 : breakpoint === 'tablet' ? 2 : 1,
  };
}
