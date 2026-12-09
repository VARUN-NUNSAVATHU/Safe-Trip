import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Platform, ImageBackground } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from '../types';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../utils/theme';
import { SafeButton } from '../components/SafeButton';
import { authService } from '../services/authService';
import { IMAGES } from '../utils/imageAssets';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useSafeRoute } from '../hooks/useSafeRouteState';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { isDesktopWeb } = useResponsiveLayout();
  const { openAuthModal, user } = useSafeRoute();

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
      <View style={styles.webContainer}>
        {/* Editorial Porcelain Top Nav */}
        <View style={styles.webTopNav}>
          <View style={styles.webNavBrand}>
            <View style={styles.webBrandPin}>
              <Ionicons name="location" size={18} color={COLORS.cream} />
            </View>
            <View>
              <Text style={styles.webBrandTitle}>Safe-Trip</Text>
              <Text style={styles.webBrandSub}>Travel with confidence.</Text>
            </View>
          </View>

          <View style={styles.webNavActions}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => openAuthModal('login')}
              style={styles.webNavSignInBtn}
            >
              <Text style={styles.webNavSignInText}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => navigation.replace('Onboarding')}
              style={styles.webNavStartBtn}
            >
              <Text style={styles.webNavStartText}>Get Started</Text>
              <Ionicons name="arrow-forward" size={14} color={COLORS.cream} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Luxury Editorial Hero */}
        <ScrollView contentContainerStyle={styles.webHeroScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.webHeroGrid}>
            <View style={styles.webHeroLeft}>
              <View style={styles.eyebrowPill}>
                <View style={styles.eyebrowDot} />
                <Text style={styles.eyebrowText}>PERSONAL SAFETY & JOURNEY INTELLIGENCE</Text>
              </View>

              <Text style={styles.webHeroHeadline}>
                Every Journey,{'\n'}
                <Text style={{ color: COLORS.coral }}>A Safer One.</Text>
              </Text>

              <Text style={styles.webHeroSubtitle}>
                Quiet luxury on the surface. Powerful safety technology underneath. Real-time tracking, smart home-zone reminders, and your loved ones always in the loop.
              </Text>

              <View style={styles.webHeroBtnRow}>
                <SafeButton
                  title="Get Started"
                  variant="teal"
                  size="lg"
                  onPress={() => navigation.replace('Onboarding')}
                  showArrow
                  style={{ minWidth: 215 }}
                />
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => openAuthModal('login')}
                  style={styles.webHeroSecondaryBtn}
                >
                  <Ionicons name="log-in-outline" size={18} color={COLORS.charcoal} />
                  <Text style={styles.webHeroSecondaryText}>Sign In to Account</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.webFeaturesRow}>
                <View style={styles.webFeatureChip}>
                  <Ionicons name="shield-checkmark-outline" size={15} color={COLORS.forest} />
                  <Text style={styles.webFeatureText}>Smart Home Geofence</Text>
                </View>
                <View style={styles.webFeatureChip}>
                  <Ionicons name="navigate-outline" size={15} color={COLORS.coral} />
                  <Text style={styles.webFeatureText}>Live Family Tracker</Text>
                </View>
                <View style={styles.webFeatureChip}>
                  <Ionicons name="accessibility-outline" size={15} color={COLORS.charcoal} />
                  <Text style={styles.webFeatureText}>Inclusive & Voice Ready</Text>
                </View>
              </View>
            </View>

            {/* Right Framed Editorial Card Preview */}
            <View style={styles.webHeroRight}>
              <View style={styles.phoneShowcaseFrame}>
                <ImageBackground
                  source={IMAGES.family}
                  style={styles.phoneShowcaseBg}
                  imageStyle={{ borderRadius: 24 }}
                  resizeMode="cover"
                >
                  <LinearGradient
                    colors={['rgba(48, 57, 74, 0.35)', 'rgba(35, 42, 56, 0.45)', 'rgba(27, 22, 18, 0.92)']}
                    locations={[0, 0.42, 1]}
                    style={styles.phoneShowcaseOverlay}
                  >
                    <View style={styles.showcaseTopRow}>
                      <View style={styles.showcaseBrandPill}>
                        <Ionicons name="location" size={14} color={COLORS.coral} />
                        <Text style={styles.showcaseBrandText}>Safe-Trip</Text>
                      </View>
                      <View style={styles.showcaseActiveChip}>
                        <View style={styles.forestDot} />
                        <Text style={styles.showcaseActiveText}>Shield Armed</Text>
                      </View>
                    </View>

                    <View>
                      <Text style={styles.showcaseTitle}>
                        Every Journey,{'\n'}A Safer One.
                      </Text>
                      <Text style={styles.showcaseSubtitle}>
                        Real-time tracking, instant alerts and your loved ones always in the loop.
                      </Text>

                      <View style={styles.showcasePager}>
                        <View style={styles.pagerBarActive} />
                        <View style={styles.pagerDot} />
                        <View style={styles.pagerDot} />
                      </View>

                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => navigation.replace('Onboarding')}
                        style={styles.showcaseCoralBtn}
                      >
                        <Text style={styles.showcaseCoralBtnText}>Begin Your Journey</Text>
                        <Ionicons name="arrow-forward" size={16} color={COLORS.cream} />
                      </TouchableOpacity>
                    </View>
                  </LinearGradient>
                </ImageBackground>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.mobileContainer}>
      <ImageBackground
        source={IMAGES.family}
        style={styles.mobileHeroBg}
        resizeMode="cover"
      >
        <LinearGradient
          colors={['rgba(35, 42, 56, 0.45)', 'rgba(35, 42, 56, 0.38)', 'rgba(28, 22, 18, 0.92)']}
          locations={[0, 0.45, 1]}
          style={styles.mobileOverlay}
        >
          {/* Top Brand Header */}
          <View style={styles.mobileTopBar}>
            <View style={styles.mobileBrandRow}>
              <View style={styles.mobilePinCircle}>
                <Ionicons name="location" size={16} color={COLORS.cream} />
              </View>
              <Text style={styles.mobileBrandText}>Safe-Trip</Text>
            </View>
            <View style={styles.mobileDashIndicator} />
          </View>

          {/* Bottom Editorial Statement & CTA */}
          <View style={styles.mobileFooter}>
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
    paddingHorizontal: 32,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.subtle,
  },
  webNavBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  webBrandPin: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.coral,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.glowCoral,
  },
  webBrandTitle: {
    fontFamily: FONTS.heading,
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.charcoal,
    letterSpacing: -0.4,
  },
  webBrandSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  webNavActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    justifyContent: 'center',
    paddingVertical: 38,
    paddingHorizontal: 28,
  },
  webHeroGrid: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 48,
    flexWrap: 'wrap',
  },
  webHeroLeft: {
    flex: 1.2,
    minWidth: 330,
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
    maxWidth: 530,
    marginBottom: 28,
  },
  webHeroBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flexWrap: 'wrap',
    marginBottom: 28,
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
    gap: 10,
  },
  webFeatureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.sand,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  webFeatureText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  webHeroRight: {
    flex: 1,
    minWidth: 300,
    alignItems: 'center',
  },
  phoneShowcaseFrame: {
    width: '100%',
    maxWidth: 370,
    height: 520,
    borderRadius: 30,
    padding: 8,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.sand,
    ...SHADOWS.float,
  },
  phoneShowcaseBg: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
  },
  phoneShowcaseOverlay: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
    borderRadius: 24,
  },
  showcaseTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  showcaseBrandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 253, 249, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 253, 249, 0.25)',
  },
  showcaseBrandText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.cream,
  },
  showcaseActiveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(71, 116, 93, 0.35)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(134, 193, 162, 0.45)',
  },
  forestDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7AC49B',
  },
  showcaseActiveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D5EFE0',
  },
  showcaseTitle: {
    fontFamily: FONTS.heading,
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.cream,
    lineHeight: 37,
    letterSpacing: -0.6,
    marginBottom: 10,
  },
  showcaseSubtitle: {
    fontSize: 13.5,
    color: 'rgba(255, 253, 249, 0.85)',
    lineHeight: 20,
    marginBottom: 16,
  },
  showcasePager: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 18,
  },
  showcaseCoralBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.coral,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
    ...SHADOWS.glowCoral,
  },
  showcaseCoralBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.cream,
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
  mobileBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mobilePinCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileBrandText: {
    fontFamily: FONTS.heading,
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.cream,
    letterSpacing: -0.3,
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
