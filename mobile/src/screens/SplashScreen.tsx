import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  ImageBackground,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from '../types';
import { COLORS, FONTS, RADIUS, SHADOWS } from '../utils/theme';
import { SafeButton } from '../components/SafeButton';
import { BrandMark } from '../components/BrandMark';
import { authService } from '../services/authService';
import { IMAGES } from '../utils/imageAssets';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useSafeRoute, useAppTheme } from '../hooks/useSafeRouteState';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { isDesktopWeb } = useResponsiveLayout();
  const { width } = useWindowDimensions();
  const { openAuthModal, user } = useSafeRoute();
  const { colors, isDark, toggleDarkMode } = useAppTheme();
  const showThreePhoneTriptych = isDesktopWeb && width >= 1040;

  useEffect(() => {
    if (user && user.email) {
      navigation.replace('MainTabs');
    }
  }, [user, navigation]);

  useEffect(() => {
    let isMounted = true;
    const checkSession = async () => {
      try {
        const isLoggedOut = await AsyncStorage.getItem('@saferoute_logged_out');
        if (isLoggedOut === 'true') return;
        const storedUser = await authService.getStoredUser();
        if (storedUser && storedUser.email && isMounted) {
          navigation.replace('MainTabs');
        }
      } catch {}
    };
    checkSession();
    return () => {
      isMounted = false;
    };
  }, [navigation]);

  if (isDesktopWeb) {
    return (
      <View style={[styles.webContainer, { backgroundColor: colors.porcelain }]}>
        {/* Editorial Startup Top Navbar */}
        <View style={[styles.webTopNav, { backgroundColor: colors.cream, borderBottomColor: colors.sand }]}>
          <View style={styles.webTopNavInner}>
            <BrandMark variant="lockup" size={38} lightText={isDark} />

            <View style={[styles.webNavCenterBadge, { backgroundColor: colors.porcelain, borderColor: colors.sand }]}>
              <View style={[styles.liveDot, { backgroundColor: colors.forest }]} />
              <Text style={[styles.webNavCenterText, { color: colors.textPrimary }]}>
                Zero-Touch Geofence & Live Family Shield
              </Text>
            </View>

            <View style={styles.webNavActions}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={toggleDarkMode}
                accessibilityRole="button"
                accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                style={[styles.webThemeBtn, { backgroundColor: colors.porcelain, borderColor: colors.sand }]}
              >
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={16}
                  color={isDark ? colors.amber : colors.textPrimary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => openAuthModal('login')}
                style={[styles.webNavSignInBtn, { backgroundColor: colors.cream, borderColor: colors.sand }]}
              >
                <Text style={[styles.webNavSignInText, { color: colors.textPrimary }]}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => navigation.replace('Onboarding')}
                style={[styles.webNavStartBtn, { backgroundColor: colors.coral }]}
              >
                <Text style={styles.webNavStartText}>Get Started</Text>
                <Ionicons name="arrow-forward" size={14} color="#FFFDF9" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.webHeroScroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Warm Editorial Blush Backdrop Hero Section */}
          <View style={styles.webHeroSection}>
            <View style={styles.webHeroGrid}>
              {/* Left Column: Brand Narrative & CTAs */}
              <View style={styles.webHeroLeft}>
                <View style={[styles.eyebrowPill, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                  <View style={[styles.eyebrowDot, { backgroundColor: colors.coral }]} />
                  <Text style={[styles.eyebrowText, { color: colors.textPrimary }]}>WELCOME TO SAFE-TRIP • PERSONAL SAFETY COMPANION</Text>
                </View>

                <Text style={[styles.webHeroHeadline, { color: colors.textPrimary }]}>
                  Every Journey,{'\n'}
                  <Text style={{ color: colors.coral }}>A Safer One.</Text>
                </Text>

                <Text style={[styles.webHeroSubtitle, { color: colors.textSecondary }]}>
                  Quiet luxury on the surface. Powerful safety technology underneath. Real-time tracking, smart home-zone reminders, and your loved ones always in the loop.
                </Text>

                <View style={styles.webHeroBtnRow}>
                  <SafeButton
                    title="Get Started"
                    variant="teal"
                    size="lg"
                    onPress={() => navigation.replace('Onboarding')}
                    showArrow
                    style={{ minWidth: 210 }}
                  />
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => openAuthModal('login')}
                    style={[styles.webHeroSecondaryBtn, { backgroundColor: colors.cream, borderColor: colors.sand }]}
                  >
                    <Ionicons name="log-in-outline" size={18} color={colors.textPrimary} />
                    <Text style={[styles.webHeroSecondaryText, { color: colors.textPrimary }]}>Sign In to Account</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.webFeaturesRow}>
                  <View style={[styles.webFeatureChip, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                    <Ionicons name="shield-checkmark-outline" size={15} color={colors.forest} />
                    <Text style={[styles.webFeatureText, { color: colors.textPrimary }]}>Smart Home Perimeter</Text>
                  </View>
                  <View style={[styles.webFeatureChip, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                    <Ionicons name="navigate-outline" size={15} color={colors.coral} />
                    <Text style={[styles.webFeatureText, { color: colors.textPrimary }]}>Live Family Tracker</Text>
                  </View>
                  <View style={[styles.webFeatureChip, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                    <Ionicons name="accessibility-outline" size={15} color={colors.textPrimary} />
                    <Text style={[styles.webFeatureText, { color: colors.textPrimary }]}>Assistive & Voice Ready</Text>
                  </View>
                </View>
              </View>

              {/* Right Column: Sandstone Signature 3-Phone Triptych */}
              <View style={styles.webHeroRight}>
                <View style={styles.triptychStage}>
                  {/* Phone 1: Onboarding Cinematic Road Photo */}
                  <View
                    style={[
                      styles.miniPhoneFrame,
                      showThreePhoneTriptych && styles.miniPhoneLeft,
                      !showThreePhoneTriptych && { display: 'none' },
                    ]}
                  >
                    <ImageBackground
                      source={IMAGES.heroJourney}
                      style={styles.miniPhoneBg}
                      imageStyle={{ borderRadius: 20 }}
                      resizeMode="cover"
                    >
                      <LinearGradient
                        colors={['transparent', 'rgba(28, 34, 47, 0.25)', 'rgba(22, 26, 35, 0.94)']}
                        locations={[0, 0.45, 1]}
                        style={styles.miniPhoneOverlay}
                      >
                        <View style={styles.miniTopBar}>
                          <View style={styles.miniBrandPill}>
                            <BrandMark variant="icon" size={16} />
                            <Text style={styles.miniBrandPillText}>Safe-Trip</Text>
                          </View>
                        </View>

                        <View>
                          <Text style={styles.miniHeroTitle}>Every{'\n'}Journey,{'\n'}A Safer One.</Text>
                          <Text style={styles.miniHeroSub}>
                            Real-time tracking & instant alerts.
                          </Text>
                          <View style={styles.miniHeroBtn}>
                            <Text style={styles.miniHeroBtnText}>Get Started</Text>
                            <Ionicons name="arrow-forward" size={11} color={COLORS.cream} />
                          </View>
                        </View>
                      </LinearGradient>
                    </ImageBackground>
                  </View>

                  {/* Phone 2 (Center Flagship): Home Dashboard & 200m Zone */}
                  <TouchableOpacity
                    activeOpacity={0.96}
                    onPress={() => navigation.replace('Onboarding')}
                    style={styles.centerPhoneFrame}
                  >
                    <View style={styles.centerPhoneInner}>
                      <View style={styles.centerTopIcons}>
                        <BrandMark variant="icon" size={22} />
                        <View style={styles.miniArmedChip}>
                          <View style={styles.miniGreenDot} />
                          <Text style={styles.miniArmedText}>Armed</Text>
                        </View>
                      </View>

                      <Text style={styles.centerHeadline}>
                        Where are we{'\n'}
                        <Text style={{ color: COLORS.coral }}>heading today?</Text>
                      </Text>

                      <View style={styles.centerSearchMock}>
                        <Ionicons name="search-outline" size={12} color={COLORS.textSecondary} />
                        <Text style={styles.centerSearchText}>Search destination</Text>
                      </View>

                      <Text style={styles.centerSectionLabel}>Quick Trips</Text>
                      <View style={styles.centerQuickGrid}>
                        {[
                          { label: 'College', icon: 'school-outline' as const },
                          { label: 'Gym', icon: 'barbell-outline' as const },
                          { label: 'Work', icon: 'briefcase-outline' as const },
                        ].map((item) => (
                          <View key={item.label} style={styles.centerQuickTile}>
                            <Ionicons name={item.icon} size={13} color={COLORS.coral} />
                            <Text style={styles.centerQuickLabel}>{item.label}</Text>
                          </View>
                        ))}
                      </View>

                      {/* Charcoal Home Zone Radar Card */}
                      <View style={styles.centerCharcoalCard}>
                        <View style={styles.centerCharcoalTop}>
                          <Text style={styles.centerCharcoalTag}>Home Zone</Text>
                          <View style={styles.centerActivePill}>
                            <View style={styles.miniGreenDot} />
                            <Text style={styles.centerActivePillText}>Active</Text>
                          </View>
                        </View>
                        <Text style={styles.centerRadiusVal}>200 m</Text>
                        <Text style={styles.centerRadiusSub}>
                          Your safety perimeter is monitoring.
                        </Text>
                      </View>

                      <View style={styles.centerRecentCard}>
                        <View style={styles.centerRecentPin}>
                          <Ionicons name="location" size={11} color={COLORS.coral} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.centerRecentTitle}>Home → College</Text>
                          <Text style={styles.centerRecentSub}>Safe arrival • 8:20 AM</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={12} color={COLORS.textSecondary} />
                      </View>
                    </View>
                  </TouchableOpacity>

                  {/* Phone 3 (Right): Live Active Journey Map + Charcoal Cockpit */}
                  <View
                    style={[
                      styles.miniPhoneFrame,
                      showThreePhoneTriptych && styles.miniPhoneRight,
                      !showThreePhoneTriptych && { display: 'none' },
                    ]}
                  >
                    <View style={styles.activePhoneInner}>
                      {/* Stylized Sandstone Map Area */}
                      <View style={styles.activeMapMock}>
                        <View style={styles.mapGridLineH1} />
                        <View style={styles.mapGridLineH2} />
                        <View style={styles.mapGridLineV1} />
                        <View style={styles.mapRouteSeg1} />
                        <View style={styles.mapRouteSeg2} />
                        <View style={styles.mapOriginDot} />
                        <View style={styles.mapDestPin}>
                          <Ionicons name="location" size={13} color={COLORS.coral} />
                        </View>
                        <View style={styles.onTripChip}>
                          <Ionicons name="car-sport" size={10} color={COLORS.charcoal} />
                          <Text style={styles.onTripText}>On Trip</Text>
                        </View>
                      </View>

                      {/* Dark Charcoal Live Telemetry Panel */}
                      <View style={styles.activeCockpitPanel}>
                        <Text style={styles.cockpitRoute}>Home → College</Text>
                        <View style={styles.cockpitLiveRow}>
                          <View style={styles.miniGreenDot} />
                          <Text style={styles.cockpitLiveText}>Live Tracking</Text>
                        </View>

                        <View style={styles.cockpitProgressTrack}>
                          <View style={styles.cockpitProgressFill} />
                        </View>

                        <View style={styles.cockpitMetrics}>
                          <View>
                            <Text style={styles.cockpitBigNum}>18 min</Text>
                            <Text style={styles.cockpitSub}>ETA</Text>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.cockpitBigNum}>7.4 km</Text>
                            <Text style={styles.cockpitSub}>Remaining</Text>
                          </View>
                        </View>

                        <View style={styles.cockpitBtnRow}>
                          <View style={styles.cockpitBtnDark}>
                            <Ionicons name="people-outline" size={11} color={COLORS.cream} />
                            <Text style={styles.cockpitBtnLabel}>Share</Text>
                          </View>
                          <View style={styles.cockpitBtnSos}>
                            <Ionicons name="call" size={11} color={COLORS.cream} />
                            <Text style={styles.cockpitBtnLabel}>SOS</Text>
                          </View>
                          <View style={styles.cockpitBtnDark}>
                            <Ionicons name="flag-outline" size={11} color={COLORS.cream} />
                            <Text style={styles.cockpitBtnLabel}>End</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Product Architecture Pillars Section */}
          <View style={styles.pillarsBand}>
            <View style={styles.pillarsHeader}>
              <Text style={[styles.pillarsEyebrow, { color: colors.coral }]}>BUILT FOR REAL COMMUTES</Text>
              <Text style={[styles.pillarsTitle, { color: colors.textPrimary }]}>
                Designed for personal independence and family peace of mind.
              </Text>
            </View>

            <View style={styles.pillarsGrid}>
              {[
                {
                  num: '01',
                  icon: 'radio-outline' as const,
                  title: 'Zero-Touch Home Geofence',
                  desc: 'Arm a custom 100m–500m perimeter around home. Stepping out prompts one-tap protection and departure alerts automatically.',
                },
                {
                  num: '02',
                  icon: 'globe-outline' as const,
                  title: 'Browser Live Shield Link',
                  desc: 'Share a live WebSocket tracker URL with family over SMS or WhatsApp — loved ones follow your route immediately with zero app install.',
                },
                {
                  num: '03',
                  icon: 'accessibility-outline' as const,
                  title: 'Inclusive Safety Copilot',
                  desc: 'Step-free route prioritization, spoken voice milestone guidance, high-contrast UI targets, and real-time weather & hazard scoring.',
                },
              ].map((pillar) => (
                <View key={pillar.num} style={[styles.pillarCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                  <View style={styles.pillarTop}>
                    <View style={[styles.pillarIconBox, { backgroundColor: colors.coralSoft }]}>
                      <Ionicons name={pillar.icon} size={18} color={colors.coral} />
                    </View>
                    <Text style={[styles.pillarNum, { color: colors.textMuted }]}>{pillar.num}</Text>
                  </View>
                  <Text style={[styles.pillarCardTitle, { color: colors.textPrimary }]}>{pillar.title}</Text>
                  <Text style={[styles.pillarCardDesc, { color: colors.textSecondary }]}>{pillar.desc}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Editorial Footer */}
          <View style={[styles.webFooter, { borderTopColor: colors.sand }]}>
            <BrandMark variant="lockup" size={30} lightText={isDark} subtitle="Every journey deserves a safer arrival." />
            <Text style={[styles.footerMeta, { color: colors.textSecondary }]}>
              Sandstone Personal Safety Platform • Real-Time Telemetry & Family Circle
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.mobileContainer}>
      <ImageBackground
        source={IMAGES.heroJourney}
        style={styles.mobileHeroBg}
        resizeMode="cover"
      >
        <LinearGradient
          colors={['rgba(24, 28, 38, 0.25)', 'rgba(28, 34, 47, 0.22)', 'rgba(22, 26, 35, 0.94)']}
          locations={[0, 0.45, 1]}
          style={styles.mobileOverlay}
        >
          {/* Top Brand Header */}
          <View style={styles.mobileTopBar}>
            <BrandMark variant="lockup" size={32} lightText subtitle="" />
            <View style={styles.mobileDashIndicator} />
          </View>

          {/* Bottom Editorial Statement & CTA */}
          <View style={styles.mobileFooter}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.coralLight, letterSpacing: 0.4, marginBottom: 6 }}>
              HELLO, TRAVELER • WELCOME TO SAFE-TRIP
            </Text>
            <Text style={styles.mobileTitle}>
              Every{'\n'}Journey,{'\n'}A Safer One.
            </Text>
            <Text style={styles.mobileSubtitle}>
              Real-time tracking, instant alerts and your loved ones always in the loop.
            </Text>

            <View style={styles.pagerRow}>
              <View style={styles.pagerBarActive} />
              <View style={styles.pagerDot} />
              <View style={styles.pagerDot} />
            </View>

            <SafeButton
              title="Get Started"
              variant="teal"
              size="lg"
              onPress={() => navigation.replace('Onboarding')}
              showArrow
              style={styles.ctaBtn}
            />

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => openAuthModal('login')}
              style={styles.mobileSignInLink}
            >
              <Text style={styles.mobileSignInText}>Sign In to Existing Account</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.porcelain,
    width: '100%',
  },
  webTopNav: {
    width: '100%',
    backgroundColor: COLORS.cream,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.sand,
    paddingHorizontal: 28,
    paddingVertical: 14,
    ...SHADOWS.subtle,
  },
  webTopNavInner: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  webNavCenterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.porcelain,
    borderWidth: 1,
    borderColor: COLORS.sand,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.forest,
  },
  webNavCenterText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.charcoal,
  },
  webNavActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  webThemeBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  webNavSignInBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.sand,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  webNavSignInText: {
    color: COLORS.charcoal,
    fontSize: 13.5,
    fontWeight: '700',
  },
  webNavStartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.coral,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    ...SHADOWS.glowCoral,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  webNavStartText: {
    color: COLORS.cream,
    fontSize: 13.5,
    fontWeight: '700',
  },
  webHeroScroll: {
    flexGrow: 1,
  },
  webHeroSection: {
    paddingTop: 42,
    paddingBottom: 46,
    paddingHorizontal: 28,
  },
  webHeroGrid: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 36,
    flexWrap: 'wrap',
  },
  webHeroLeft: {
    flex: 1,
    minWidth: 330,
    maxWidth: 520,
    alignItems: 'flex-start',
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.sand,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginBottom: 18,
  },
  eyebrowDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.coral,
  },
  eyebrowText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1,
    color: COLORS.charcoal,
  },
  webHeroHeadline: {
    fontFamily: FONTS.heading,
    fontSize: 48,
    fontWeight: '800',
    color: COLORS.charcoal,
    lineHeight: 54,
    letterSpacing: -1.2,
    marginBottom: 16,
  },
  webHeroSubtitle: {
    fontFamily: FONTS.body,
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 26,
    maxWidth: 500,
    marginBottom: 28,
  },
  webHeroBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flexWrap: 'wrap',
    marginBottom: 26,
  },
  webHeroSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.sand,
    ...SHADOWS.subtle,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  webHeroSecondaryText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.charcoal,
  },
  webFeaturesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  webFeatureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.sand,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  webFeatureText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  /* Right Triptych Showcase */
  webHeroRight: {
    flex: 1.25,
    minWidth: 320,
    alignItems: 'center',
    justifyContent: 'center',
  },
  triptychStage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 12,
  },
  miniPhoneFrame: {
    width: 196,
    height: 392,
    borderRadius: 26,
    padding: 5,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.sand,
    ...SHADOWS.card,
  },
  miniPhoneLeft: {
    marginTop: 18,
  },
  miniPhoneRight: {
    marginTop: 18,
  },
  miniPhoneBg: {
    flex: 1,
    borderRadius: 21,
    overflow: 'hidden',
  },
  miniPhoneOverlay: {
    flex: 1,
    padding: 15,
    justifyContent: 'space-between',
    borderRadius: 21,
  },
  miniTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniBrandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(28, 34, 47, 0.52)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  miniBrandPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.cream,
  },
  miniHeroTitle: {
    fontFamily: FONTS.heading,
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.cream,
    lineHeight: 23,
    marginBottom: 5,
  },
  miniHeroSub: {
    fontSize: 10.5,
    color: 'rgba(255, 253, 249, 0.85)',
    marginBottom: 10,
  },
  miniHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.coral,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  miniHeroBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.cream,
  },
  centerPhoneFrame: {
    width: 234,
    height: 440,
    borderRadius: 30,
    padding: 6,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.sand,
    ...SHADOWS.float,
    zIndex: 2,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  centerPhoneInner: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: COLORS.porcelain,
    padding: 15,
    justifyContent: 'space-between',
  },
  centerTopIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniArmedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.forestSoft,
    borderWidth: 1,
    borderColor: COLORS.forestBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  miniGreenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.forest,
  },
  miniArmedText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.forest,
  },
  centerHeadline: {
    fontFamily: FONTS.heading,
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.charcoal,
    lineHeight: 23,
    letterSpacing: -0.4,
  },
  centerSearchMock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.sand,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  centerSearchText: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
  },
  centerSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.charcoal,
  },
  centerQuickGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  centerQuickTile: {
    flex: 1,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.sand,
    borderRadius: 11,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 3,
  },
  centerQuickLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.charcoal,
  },
  centerCharcoalCard: {
    backgroundColor: COLORS.charcoal,
    borderRadius: 16,
    padding: 12,
  },
  centerCharcoalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  centerCharcoalTag: {
    fontSize: 10.5,
    fontWeight: '600',
    color: 'rgba(255, 253, 249, 0.78)',
  },
  centerActivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(71, 116, 93, 0.35)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  centerActivePillText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#A7DFC0',
  },
  centerRadiusVal: {
    fontFamily: FONTS.heading,
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.cream,
  },
  centerRadiusSub: {
    fontSize: 9.5,
    color: 'rgba(255, 253, 249, 0.7)',
    marginTop: 2,
  },
  centerRecentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.cream,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.sand,
    padding: 9,
  },
  centerRecentPin: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerRecentTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.charcoal,
  },
  centerRecentSub: {
    fontSize: 9,
    color: COLORS.textSecondary,
  },
  /* Right Phone: Active Journey Map Mock */
  activePhoneInner: {
    flex: 1,
    borderRadius: 21,
    overflow: 'hidden',
    backgroundColor: COLORS.porcelain,
  },
  activeMapMock: {
    flex: 1,
    backgroundColor: '#EFE6DA',
    position: 'relative',
  },
  mapGridLineH1: {
    position: 'absolute',
    top: 48,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: 'rgba(255, 253, 249, 0.72)',
  },
  mapGridLineH2: {
    position: 'absolute',
    bottom: 42,
    left: 0,
    right: 0,
    height: 8,
    backgroundColor: 'rgba(255, 253, 249, 0.72)',
  },
  mapGridLineV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 88,
    width: 7,
    backgroundColor: 'rgba(255, 253, 249, 0.72)',
  },
  mapRouteSeg1: {
    position: 'absolute',
    bottom: 44,
    left: 42,
    width: 52,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.coral,
    transform: [{ rotate: '-28deg' }],
  },
  mapRouteSeg2: {
    position: 'absolute',
    top: 48,
    left: 86,
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.coral,
    transform: [{ rotate: '-35deg' }],
  },
  mapOriginDot: {
    position: 'absolute',
    bottom: 30,
    left: 36,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.cream,
    borderWidth: 3,
    borderColor: COLORS.coral,
  },
  mapDestPin: {
    position: 'absolute',
    top: 26,
    right: 36,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.cream,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.subtle,
  },
  onTripChip: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.cream,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    ...SHADOWS.subtle,
  },
  onTripText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.charcoal,
  },
  activeCockpitPanel: {
    backgroundColor: COLORS.charcoal,
    padding: 13,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    marginTop: -10,
  },
  cockpitRoute: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.cream,
  },
  cockpitLiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
    marginBottom: 8,
  },
  cockpitLiveText: {
    fontSize: 9.5,
    color: '#A7DFC0',
    fontWeight: '600',
  },
  cockpitProgressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 253, 249, 0.16)',
    marginBottom: 10,
  },
  cockpitProgressFill: {
    width: '68%',
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.coral,
  },
  cockpitMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cockpitBigNum: {
    fontFamily: FONTS.heading,
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.cream,
  },
  cockpitSub: {
    fontSize: 9,
    color: 'rgba(255, 253, 249, 0.65)',
  },
  cockpitBtnRow: {
    flexDirection: 'row',
    gap: 6,
  },
  cockpitBtnDark: {
    flex: 1,
    backgroundColor: '#39455C',
    borderRadius: 9,
    paddingVertical: 6,
    alignItems: 'center',
    gap: 2,
  },
  cockpitBtnSos: {
    flex: 1,
    backgroundColor: COLORS.coral,
    borderRadius: 9,
    paddingVertical: 6,
    alignItems: 'center',
    gap: 2,
  },
  cockpitBtnLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
  /* Product Pillars Band */
  pillarsBand: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingTop: 10,
    paddingBottom: 42,
  },
  pillarsHeader: {
    marginBottom: 20,
  },
  pillarsEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: COLORS.coral,
    marginBottom: 4,
  },
  pillarsTitle: {
    fontFamily: FONTS.heading,
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.charcoal,
    letterSpacing: -0.4,
  },
  pillarsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  pillarCard: {
    flex: 1,
    minWidth: 260,
    backgroundColor: COLORS.cream,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.sand,
    padding: 20,
    ...SHADOWS.subtle,
  },
  pillarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pillarIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.coralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillarNum: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  pillarCardTitle: {
    fontFamily: FONTS.heading,
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.charcoal,
    marginBottom: 6,
  },
  pillarCardDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  webFooter: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingVertical: 22,
    borderTopWidth: 1,
    borderTopColor: COLORS.sand,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  footerMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  /* Mobile Full-Bleed Editorial Screen */
  mobileContainer: {
    flex: 1,
    backgroundColor: COLORS.charcoal,
  },
  mobileHeroBg: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  mobileOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 42,
    paddingBottom: 32,
  },
  mobileTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mobileDashIndicator: {
    width: 18,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 253, 249, 0.7)',
  },
  mobileFooter: {
    width: '100%',
  },
  mobileTitle: {
    fontFamily: FONTS.heading,
    fontSize: 38,
    fontWeight: '800',
    color: COLORS.cream,
    lineHeight: 42,
    letterSpacing: -0.8,
    marginBottom: 12,
  },
  mobileSubtitle: {
    fontFamily: FONTS.body,
    fontSize: 14.5,
    color: 'rgba(255, 253, 249, 0.85)',
    lineHeight: 21,
    marginBottom: 18,
    maxWidth: 320,
  },
  pagerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 22,
  },
  pagerBarActive: {
    width: 24,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.coral,
  },
  pagerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 253, 249, 0.4)',
  },
  ctaBtn: {
    width: '100%',
    marginBottom: 14,
  },
  mobileSignInLink: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    minHeight: 44,
  },
  mobileSignInText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: 'rgba(255, 253, 249, 0.88)',
    textDecorationLine: 'underline',
  },
});
