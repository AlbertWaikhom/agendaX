import React, { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { CalendarDays, CheckCheck, ShieldCheck, Wallet } from 'lucide-react-native';

import { useWorkspace } from '../../context/WorkspaceContext';
import { PlanoraGradients } from '../../constants/theme';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { HapticService } from '../../utils/haptics';
import {
  AmbientBackground,
  AnimatedEntrance,
  FloatingWorkspaceIllustration,
  GlassInput,
  GradientButton,
  GradientText,
  SpotlightGlassCard,
} from '../../components/planora';
import { createOnboardingStyles } from './OnboardingScreen.styles';

const FEATURES = [
  {
    id: 'tasks',
    title: 'Task & Priority Management',
    accentColor: '#818CF8',
    borderGradient: PlanoraGradients.featureTask,
    iconBgColors: ['rgba(99, 102, 241, 0.34)', 'rgba(67, 56, 202, 0.22)'] as const,
    Icon: CheckCheck,
  },
  {
    id: 'calendar',
    title: 'Calendar & Event Timeline',
    accentColor: '#C084FC',
    borderGradient: PlanoraGradients.featureCalendar,
    iconBgColors: ['rgba(168, 85, 247, 0.34)', 'rgba(126, 34, 206, 0.22)'] as const,
    Icon: CalendarDays,
  },
  {
    id: 'expenses',
    title: 'Monthly Expense Tracker & Graphs',
    accentColor: '#34D399',
    borderGradient: PlanoraGradients.featureExpense,
    iconBgColors: ['rgba(16, 185, 129, 0.34)', 'rgba(6, 182, 212, 0.22)'] as const,
    Icon: Wallet,
  },
  {
    id: 'privacy',
    title: '100% Private Offline Local SQLite Storage',
    accentColor: '#38BDF8',
    borderGradient: PlanoraGradients.featureSecurity,
    iconBgColors: ['rgba(56, 189, 248, 0.34)', 'rgba(37, 99, 235, 0.22)'] as const,
    Icon: ShieldCheck,
  },
] as const;

const BRAND_DESCRIPTION =
  'Your all-in-one productivity planner to organize work, time, finances, and goals — all in a private, offline workspace.';

export const OnboardingScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  const reduceMotion = useReducedMotion();
  const styles = useMemo(() => createOnboardingStyles(layout), [layout]);

  const { initializeUser } = useWorkspace();

  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submittingRef = useRef(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const inputShakeAnim = useRef(new Animated.Value(0)).current;
  const exitFadeAnim = useRef(new Animated.Value(1)).current;

  const triggerErrorShake = () => {
    if (reduceMotion) return;
    inputShakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(inputShakeAnim, { toValue: -7, duration: 55, useNativeDriver: true }),
      Animated.timing(inputShakeAnim, { toValue: 7, duration: 55, useNativeDriver: true }),
      Animated.timing(inputShakeAnim, { toValue: -4, duration: 50, useNativeDriver: true }),
      Animated.timing(inputShakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleCreateWorkspace = async () => {
    if (submittingRef.current || loading) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name or workspace alias');
      if (Platform.OS !== 'web') {
        HapticService.error();
      }
      triggerErrorShake();
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError('');

    try {
      if (!reduceMotion) {
        await new Promise<void>((resolve) => {
          Animated.timing(exitFadeAnim, {
            toValue: 0.86,
            duration: 180,
            useNativeDriver: true,
          }).start(() => resolve());
        });
      }

      const success = await initializeUser(trimmed);
      if (!success) {
        exitFadeAnim.setValue(1);
        setError('Failed to initialize workspace. Please try again.');
        setLoading(false);
        submittingRef.current = false;
      } else if (Platform.OS !== 'web') {
        HapticService.success();
      }
    } catch {
      exitFadeAnim.setValue(1);
      setError('Failed to initialize workspace. Please try again.');
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const handleInputFocus = () => {
    if (!layout.isSplitLayout) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: !reduceMotion });
      }, 180);
    }
  };

  const brandIdentityBlock = (
    <View style={styles.brandHeaderCentered}>
      <AnimatedEntrance delay={40} duration={500} offsetY={12} initialScale={0.9}>
        <LinearGradient
          colors={['rgba(168, 85, 247, 0.55)', 'rgba(99, 102, 241, 0.3)', 'rgba(56, 189, 248, 0.35)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.logoFrameBorder}
        >
          <View style={styles.logoFrameInner}>
              <Image
                source={require('../../../assets/product-logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
                accessibilityLabel="AgendaX logo"
              />
            </View>
          </LinearGradient>
        </AnimatedEntrance>

        <AnimatedEntrance delay={110} duration={480} offsetY={14}>
          <Text style={styles.brandTitle}>AgendaX</Text>
        </AnimatedEntrance>

        <AnimatedEntrance delay={170} duration={480} offsetY={12} style={styles.taglineWrap}>
          <GradientText colors={PlanoraGradients.brandTagline} style={styles.taglineText} animated>
            Plan. Organize. Track.
          </GradientText>
        </AnimatedEntrance>

      {layout.isSplitLayout && (
        <>
          <AnimatedEntrance delay={220} duration={440} offsetY={10}>
            <LinearGradient
              colors={PlanoraGradients.dividerPill}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.dividerPill}
            />
          </AnimatedEntrance>

          <AnimatedEntrance delay={260} duration={460} offsetY={12}>
            <Text style={styles.brandDescription}>{BRAND_DESCRIPTION}</Text>
          </AnimatedEntrance>
        </>
      )}
    </View>
  );

  const illustrationBlock = (
    <AnimatedEntrance
      delay={layout.isSplitLayout ? 320 : 210}
      duration={540}
      offsetY={16}
      initialScale={0.95}
      style={layout.isSplitLayout ? styles.illustrationWrapSplit : styles.illustrationWrapStacked}
    >
      <FloatingWorkspaceIllustration
        variant={layout.isSplitLayout ? 'full' : 'compact'}
        simplified={layout.isMobile}
      />
    </AnimatedEntrance>
  );

  const welcomeHeadingBlock = (
    <AnimatedEntrance delay={layout.isSplitLayout ? 140 : 260} duration={480} offsetY={14}>
      <View style={styles.welcomeHeaderBlock}>
        <Text style={styles.eyebrowText}>WELCOME TO AGENDAX</Text>
        <Text style={styles.headlinePrimary}>Get Started with a</Text>
        <View style={styles.headlineGradientRow}>
          <GradientText colors={PlanoraGradients.headlineAccent} style={styles.headlineGradientText} animated>
            Smarter Planner
          </GradientText>
          <Svg width={22} height={22} viewBox="0 0 24 24" style={styles.sparkleAccent}>
            <Path
              d="M4 10L11 4"
              stroke="#A855F7"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <Path
              d="M7 14L17 11"
              stroke="#818CF8"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <Path
              d="M6 19L14 19"
              stroke="#22D3EE"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </Svg>
        </View>
        {!layout.isSplitLayout && (
          <Text style={styles.mobileWelcomeDesc}>{BRAND_DESCRIPTION}</Text>
        )}
      </View>
    </AnimatedEntrance>
  );

  const featureCardsBlock = (
    <View style={styles.featuresGrid}>
      {FEATURES.map((item, idx) => {
        const IconComp = item.Icon;
        const iconSize = layout.isMobile ? 18 : 20;
        const baseDelay = layout.isSplitLayout ? 200 : 300;

        return (
          <AnimatedEntrance
            key={item.id}
            delay={baseDelay + idx * 65}
            duration={440}
            offsetY={14}
            style={layout.featureColumns === 2 ? styles.featureCardHalf : styles.featureCardFull}
          >
            <SpotlightGlassCard
              title={item.title}
              accentColor={item.accentColor}
              borderGradient={item.borderGradient}
              iconBgColors={item.iconBgColors}
              compact={layout.isMobile}
              icon={<IconComp size={iconSize} color={item.accentColor} strokeWidth={2.1} />}
            />
          </AnimatedEntrance>
        );
      })}
    </View>
  );

  const onboardingFormBlock = (
    <AnimatedEntrance delay={layout.isSplitLayout ? 420 : 480} duration={460} offsetY={14}>
      <View style={styles.formBlock}>
        <Animated.View style={{ transform: [{ translateX: inputShakeAnim }] }}>
          <GlassInput
            label="Your Name or Alias"
            placeholder="e.g. Alex, Sarah, Founder"
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (error) setError('');
            }}
            onClear={() => setError('')}
            onFocus={handleInputFocus}
            onSubmitEditing={handleCreateWorkspace}
            returnKeyType="go"
            autoCapitalize="words"
            autoCorrect={false}
            editable={!loading}
            error={error}
          />
        </Animated.View>

        <GradientButton
          title="Get Started"
          loadingTitle="Creating Workspace..."
          loading={loading}
          onPress={handleCreateWorkspace}
        />

        <Text style={styles.footerNote}>
          A unique local workspace ID will be generated for this device.
        </Text>
      </View>
    </AnimatedEntrance>
  );

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <StatusBar barStyle="light-content" backgroundColor="#050814" />
      <AmbientBackground compact={layout.isMobile} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <Animated.View style={[styles.stageContainer, { opacity: exitFadeAnim }]}>
            {layout.isSplitLayout ? (
              <View style={styles.splitRow}>
                <View style={styles.brandColumn}>
                  {brandIdentityBlock}
                  {illustrationBlock}
                </View>

                <View style={styles.onboardingColumn}>
                  {welcomeHeadingBlock}
                  {featureCardsBlock}
                  {onboardingFormBlock}
                </View>
              </View>
            ) : (
              <View style={styles.singleColumn}>
                {brandIdentityBlock}
                {illustrationBlock}
                <View style={styles.onboardingStacked}>
                  {welcomeHeadingBlock}
                  {featureCardsBlock}
                  {onboardingFormBlock}
                </View>
              </View>
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};
