import { StyleSheet } from 'react-native';
import { FontFamilies } from '../../constants/theme';
import { ResponsiveLayoutInfo } from '../../hooks/useResponsiveLayout';

export const createOnboardingStyles = (layout: ResponsiveLayoutInfo) => {
  const {
    width,
    isCompactMobile,
    isLargeMobile,
    isTabletPortrait,
    isTabletLandscape,
    isDesktop,
    isSplitLayout,
  } = layout;

  const horizontalPad = isCompactMobile
    ? width < 380
      ? 16
      : 20
    : isLargeMobile
      ? 24
      : isTabletPortrait
        ? 32
        : isTabletLandscape
          ? 40
          : 56;

  const logoSize = isDesktop
    ? 92
    : isTabletLandscape
      ? 86
      : isTabletPortrait
        ? 76
        : isLargeMobile
          ? 70
          : 64;

  const brandTitleSize = isDesktop
    ? 46
    : isTabletLandscape
      ? 40
      : isTabletPortrait
        ? 36
        : isLargeMobile
          ? 32
          : 28;

  const taglineSize = isDesktop
    ? 18
    : isTabletLandscape
      ? 17
      : isTabletPortrait
        ? 16.5
        : isLargeMobile
          ? 15.5
          : 14.5;

  const headlineSize = isDesktop
    ? 38
    : isTabletLandscape
      ? 33
      : isTabletPortrait
        ? 29
        : isLargeMobile
          ? 25
          : 22;

  const headlineLineHeight = Math.round(headlineSize * 1.18);

  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: '#050814',
    },
    keyboardView: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: horizontalPad,
      paddingVertical: isSplitLayout ? 28 : isTabletPortrait ? 24 : 18,
    },
    stageContainer: {
      width: '100%',
      maxWidth: isDesktop ? 1240 : isTabletLandscape ? 1100 : isTabletPortrait ? 640 : 540,
      alignSelf: 'center',
    },
    splitRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: isDesktop ? 64 : 40,
    },
    singleColumn: {
      flexDirection: 'column',
      alignItems: 'center',
      width: '100%',
    },

    // Left Column (Brand Experience)
    brandColumn: {
      flex: isDesktop ? 0.92 : 0.9,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
    },
    brandHeaderCentered: {
      width: '100%',
      alignItems: 'center',
    },
    logoFrameBorder: {
      width: logoSize,
      height: logoSize,
      borderRadius: Math.round(logoSize * 0.27),
      padding: 1.5,
      shadowColor: '#8B5CF6',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.35,
      shadowRadius: 24,
      elevation: 12,
      marginBottom: isSplitLayout ? 18 : isTabletPortrait ? 14 : 12,
    },
    logoFrameInner: {
      flex: 1,
      borderRadius: Math.round(logoSize * 0.27) - 1.5,
      backgroundColor: 'rgba(10, 14, 30, 0.92)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: Math.round(logoSize * 0.14),
    },
    logoImage: {
      width: '100%',
      height: '100%',
    },
    brandTitle: {
      fontFamily: FontFamilies.displayExtraBold,
      fontSize: brandTitleSize,
      lineHeight: Math.round(brandTitleSize * 1.1),
      color: '#F8FAFC',
      letterSpacing: 1.6,
      textAlign: 'center',
    },
    taglineWrap: {
      marginTop: 5,
      alignItems: 'center',
    },
    taglineText: {
      fontFamily: FontFamilies.displayBold,
      fontSize: taglineSize,
      lineHeight: Math.round(taglineSize * 1.3),
      letterSpacing: 0.3,
      textAlign: 'center',
    },
    dividerPill: {
      width: 54,
      height: 3.5,
      borderRadius: 99,
      marginTop: isSplitLayout ? 16 : 12,
      marginBottom: isSplitLayout ? 16 : 12,
    },
    brandDescription: {
      fontFamily: FontFamilies.bodyRegular,
      fontSize: isDesktop ? 15 : isTabletLandscape ? 14 : isTabletPortrait ? 14 : 13,
      lineHeight: isDesktop ? 23 : 20,
      color: '#94A3B8',
      textAlign: 'center',
      maxWidth: isSplitLayout ? 375 : isTabletPortrait ? 480 : 340,
    },
    illustrationWrapSplit: {
      marginTop: isDesktop ? 26 : 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    illustrationWrapStacked: {
      marginTop: isTabletPortrait ? 14 : 10,
      marginBottom: isTabletPortrait ? 18 : 12,
      alignItems: 'center',
      justifyContent: 'center',
    },

    // Right Column (Onboarding Content)
    onboardingColumn: {
      flex: isDesktop ? 1.08 : 1.1,
      maxWidth: isDesktop ? 580 : 540,
      width: '100%',
      justifyContent: 'center',
    },
    onboardingStacked: {
      width: '100%',
      alignItems: 'stretch',
    },
    welcomeHeaderBlock: {
      alignItems: isSplitLayout ? 'flex-start' : 'center',
      marginBottom: isSplitLayout ? 22 : isTabletPortrait ? 18 : 14,
    },
    eyebrowText: {
      fontFamily: FontFamilies.displayBold,
      fontSize: isCompactMobile ? 11 : 12,
      letterSpacing: 2.2,
      color: '#A78BFA',
      textTransform: 'uppercase',
      marginBottom: 6,
      textAlign: isSplitLayout ? 'left' : 'center',
    },
    headlinePrimary: {
      fontFamily: FontFamilies.displayExtraBold,
      fontSize: headlineSize,
      lineHeight: headlineLineHeight,
      color: '#F8FAFC',
      letterSpacing: -0.5,
      textAlign: isSplitLayout ? 'left' : 'center',
    },
    headlineGradientRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: isSplitLayout ? 'flex-start' : 'center',
      flexWrap: 'wrap',
    },
    headlineGradientText: {
      fontFamily: FontFamilies.displayExtraBold,
      fontSize: headlineSize,
      lineHeight: headlineLineHeight,
      letterSpacing: -0.5,
      textAlign: isSplitLayout ? 'left' : 'center',
    },
    sparkleAccent: {
      marginLeft: 8,
      marginBottom: 4,
    },
    mobileWelcomeDesc: {
      fontFamily: FontFamilies.bodyRegular,
      fontSize: 13.5,
      lineHeight: 20,
      color: '#94A3B8',
      textAlign: 'center',
      marginTop: 8,
      maxWidth: 400,
    },

    // Feature Grid (2x2 on tablet/desktop/large mobile, 1-col on compact phones <420px)
    featuresGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: isSplitLayout ? 13 : isTabletPortrait ? 12 : 10,
      columnGap: isSplitLayout ? 13 : 10,
      marginBottom: isSplitLayout ? 24 : isTabletPortrait ? 20 : 18,
    },
    featureCardHalf: {
      width: '48.6%',
    },
    featureCardFull: {
      width: '100%',
    },

    // Form Block
    formBlock: {
      width: '100%',
      gap: 14,
    },
    footerNote: {
      fontFamily: FontFamilies.bodyRegular,
      fontSize: 12,
      lineHeight: 17,
      color: '#64748B',
      textAlign: 'center',
      marginTop: 2,
    },
  });
};
