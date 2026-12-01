import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeTypography } from '../../theme';
import { ModuleGradientKey } from '../../theme/gradients';
import { AnimatedTab } from '../animations/AnimatedTab';
import { AnimatedEntrance } from '../planora/AnimatedEntrance';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  rightContent?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = React.memo(
  ({ title, subtitle, rightContent }) => {
    const { semantic } = useTheme();
    return (
      <AnimatedEntrance delay={0} duration={300} offsetY={10}>
        <View style={styles.pageHeaderRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.pageTitle, { color: semantic.textPrimary }]} numberOfLines={1}>
              {title}
            </Text>
            {!!subtitle && (
              <Text style={[styles.pageSubtitle, { color: semantic.textSecondary }]} numberOfLines={2}>
                {subtitle}
              </Text>
            )}
          </View>
          {rightContent && <View style={styles.rightActions}>{rightContent}</View>}
        </View>
      </AnimatedEntrance>
    );
  }
);

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  scrollable = false,
  moduleKey = 'brand',
}: {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (val: T) => void;
  scrollable?: boolean;
  moduleKey?: ModuleGradientKey;
}) {
  return (
    <AnimatedTab
      options={options}
      value={value}
      onChange={onChange}
      scrollable={scrollable}
      moduleKey={moduleKey}
    />
  );
}

const styles = StyleSheet.create({
  pageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  pageTitle: {
    fontFamily: ThemeTypography.fonts.displayExtraBold,
    fontSize: 24,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontFamily: ThemeTypography.fonts.bodyRegular,
    fontSize: 13.5,
    marginTop: 2,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
});
