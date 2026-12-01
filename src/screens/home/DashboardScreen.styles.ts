import { StyleSheet } from 'react-native';
import { ResponsiveLayoutInfo } from '../../hooks/useResponsiveLayout';

export const createDashboardStyles = (layout: ResponsiveLayoutInfo) => {
  const { isCompactMobile, isLargeMobile, isMobile, isTabletPortrait, isDesktop } = layout;

  const horizontalPad = isCompactMobile
    ? 14
    : isLargeMobile
      ? 18
      : isTabletPortrait
        ? 20
        : isDesktop
          ? 28
          : 22;

  const sectionGap = isMobile ? 14 : 16;

  return StyleSheet.create({
    root: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: horizontalPad,
      paddingTop: 16,
      paddingBottom: isMobile ? 28 : 36,
      width: '100%',
    },
    stage: {
      width: '100%',
      maxWidth: 1400,
      alignSelf: 'center',
      gap: sectionGap,
      minWidth: 0,
    },
    statGridRow4: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: 12,
      width: '100%',
      minWidth: 0,
    },
    statCardQuarter: {
      flex: 1,
      minWidth: 0,
    },
    statGrid2x2: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 10,
      columnGap: 10,
      width: '100%',
      minWidth: 0,
    },
    statCardHalf: {
      width: '48.4%',
      minWidth: 0,
    },
    colStack: {
      gap: sectionGap,
      minWidth: 0,
    },
  });
};
