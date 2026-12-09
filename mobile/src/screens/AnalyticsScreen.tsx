import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../utils/theme';
import { API_BASE_URL } from '../services/apiConfig';
import { authService } from '../services/authService';
import { useSafeRoute } from '../hooks/useSafeRouteState';
import { WebHeader } from '../components/WebHeader';
import { ScreenHeader } from '../components/ScreenHeader';
import { SafeButton } from '../components/SafeButton';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { SectionCard } from '../components/ui/SectionCard';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';

type Props = NativeStackScreenProps<RootStackParamList, 'Analytics'>;

export const AnalyticsScreen: React.FC<Props> = ({ navigation }) => {
  const { isDesktopWeb, isWideDesktop } = useResponsiveLayout();
  const { tripHistory, contacts, openAuthModal, user } = useSafeRoute();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tripStats, setTripStats] = useState<any[]>([]);
  const [communityRows, setCommunityRows] = useState<any[]>([]);
  const [subscription, setSubscription] = useState<any>(null);
  const [isUpgrading, setIsUpgrading] = useState(false);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const token = await authService.getStoredToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      const [statsRes, relRes, subRes] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/analytics/trip-stats`, { headers }).then((r) => r.json()),
        fetch(`${API_BASE_URL}/analytics/relational-report`, { headers }).then((r) => r.json()),
        fetch(`${API_BASE_URL}/payments/subscription`, { headers }).then((r) => r.json()),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value?.success) {
        setTripStats(statsRes.value.stats || []);
      }
      if (relRes.status === 'fulfilled' && relRes.value?.success) {
        setCommunityRows(relRes.value.rows || []);
      }
      if (subRes.status === 'fulfilled' && subRes.value?.success) {
        setSubscription(subRes.value);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load journey insights.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleUpgradeFamilyShield = async () => {
    setIsUpgrading(true);
    setError(null);
    try {
      const token = await authService.getStoredToken();
      if (!token) {
        openAuthModal('login');
        return;
      }

      const checkoutRes = await fetch(`${API_BASE_URL}/payments/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ planId: 'plan_family_shield_plus' }),
      });
      const checkoutJson = await checkoutRes.json();
      if (!checkoutRes.ok) throw new Error(checkoutJson.message || 'Unable to start checkout.');

      const actRes = await fetch(`${API_BASE_URL}/payments/activate-sandbox`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          planId: 'plan_family_shield_plus',
          sessionId: checkoutJson.session?.sessionId,
        }),
      });
      const actJson = await actRes.json();
      if (!actRes.ok) throw new Error(actJson.message || 'Unable to activate Family Shield Plus.');

      await loadDashboard();
    } catch (err: any) {
      setError(err?.message || 'Upgrade could not be completed.');
    } finally {
      setIsUpgrading(false);
    }
  };

  const totalTrips = tripStats.reduce((s, r) => s + (r.totalTrips || 0), 0) || tripHistory.length;
  const totalKm =
    tripStats.reduce((s, r) => s + (r.totalDistanceKm || 0), 0) ||
    Number(tripHistory.reduce((s, t) => s + (t.distanceKm || 0), 0).toFixed(1));
  const maxModeTrips = Math.max(1, ...tripStats.map((r) => r.totalTrips || 1));

  return (
    <View style={styles.container}>
      <WebHeader activeRoute="Analytics" title="Journey Insights" />
      <ScrollView
        style={styles.mainScrollView}
        contentContainerStyle={[styles.scrollContent, isDesktopWeb && styles.webScrollContent]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.responsiveShell, isDesktopWeb && styles.webResponsiveShell]}>
          {!isDesktopWeb && (
            <ScreenHeader
              title="Journey Insights"
              subtitle="Your travel summary & Family Shield plan"
              showBack
              onBack={() => navigation.goBack()}
            />
          )}

          {error && (
            <ErrorBanner
              title="Insights Notice"
              message={error}
              onRetry={loadDashboard}
              onDismiss={() => setError(null)}
            />
          )}

          {/* Top Summary KPI Strip */}
          <View style={styles.kpiRow}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiValue}>{totalTrips}</Text>
              <Text style={styles.kpiLabel}>Total Journeys</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiValue}>{totalKm} km</Text>
              <Text style={styles.kpiLabel}>Distance Tracked</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiValue}>{contacts.length}</Text>
              <Text style={styles.kpiLabel}>Trusted Contacts</Text>
            </View>
          </View>

          {!user.email ? (
            <SectionCard
              title="Sign in to sync your insights"
              subtitle="Create a free account to view cross-device trip history, safety trends, and Family Shield Plus."
            >
              <SafeButton
                title="Sign In or Create Account"
                variant="teal"
                onPress={() => openAuthModal('login')}
              />
            </SectionCard>
          ) : isLoading ? (
            <LoadingState message="Loading your journey insights..." />
          ) : (
            <View style={isWideDesktop ? styles.webColumnsRow : undefined}>
              {/* Left Column: Membership & Recent Summary */}
              <View style={isWideDesktop ? styles.webLeftCol : undefined}>
                <SectionCard
                  title="Family Shield Plus"
                  subtitle={`Current plan: ${subscription?.plan?.name || 'SafeTrip Standard'}`}
                  rightSlot={
                    <View style={styles.planPill}>
                      <Text style={styles.planPillText}>
                        {subscription?.tier === 'FAMILY_SHIELD_PLUS' ? 'ACTIVE' : 'STANDARD'}
                      </Text>
                    </View>
                  }
                >
                  <View style={styles.perksList}>
                    <View style={styles.perkRow}>
                      <Ionicons name="checkmark-circle" size={16} color={COLORS.brandGreen} />
                      <Text style={styles.perkText}>Unlimited Home & Campus Safe Zones</Text>
                    </View>
                    <View style={styles.perkRow}>
                      <Ionicons name="checkmark-circle" size={16} color={COLORS.brandGreen} />
                      <Text style={styles.perkText}>Priority SMS & WhatsApp arrival alerts</Text>
                    </View>
                    <View style={styles.perkRow}>
                      <Ionicons name="checkmark-circle" size={16} color={COLORS.brandGreen} />
                      <Text style={styles.perkText}>Automatic overdue-trip safety check-ins</Text>
                    </View>
                  </View>

                  {subscription?.tier !== 'FAMILY_SHIELD_PLUS' ? (
                    <SafeButton
                      title={isUpgrading ? 'Upgrading...' : 'Upgrade to Shield+ — $4.99/mo'}
                      variant="teal"
                      onPress={handleUpgradeFamilyShield}
                      disabled={isUpgrading}
                      icon={<Ionicons name="shield-checkmark" size={16} color={COLORS.white} />}
                      style={{ marginTop: 14 }}
                    />
                  ) : (
                    <View style={styles.activeBanner}>
                      <Ionicons name="shield-checkmark" size={16} color={COLORS.brandGreenDark} />
                      <Text style={styles.activeBannerText}>Your Family Shield Plus protection is active</Text>
                    </View>
                  )}
                </SectionCard>
              </View>

              {/* Right Column: Mode Breakdown & Activity */}
              <View style={isWideDesktop ? styles.webRightCol : undefined}>
                <SectionCard
                  title="Travel Breakdown"
                  subtitle="Distance and journeys by transport mode"
                  rightSlot={
                    <TouchableOpacity onPress={loadDashboard}>
                      <Ionicons name="refresh" size={18} color={COLORS.brandGreen} />
                    </TouchableOpacity>
                  }
                >
                  {tripStats.length > 0 ? (
                    tripStats.map((row: any, idx: number) => {
                      const pct = Math.max(12, Math.round(((row.totalTrips || 1) / maxModeTrips) * 100));
                      return (
                        <View key={idx} style={styles.modeRow}>
                          <View style={styles.modeHeader}>
                            <Text style={styles.modeTitle}>{row.transportMode}</Text>
                            <Text style={styles.modeMeta}>
                              {row.totalTrips} {row.totalTrips === 1 ? 'trip' : 'trips'} • {row.totalDistanceKm} km
                            </Text>
                          </View>
                          <View style={styles.barTrack}>
                            <View style={[styles.barFill, { width: `${pct}%` }]} />
                          </View>
                        </View>
                      );
                    })
                  ) : (
                    <Text style={styles.emptyText}>
                      Complete your first journey to see a breakdown of your commutes by transport mode.
                    </Text>
                  )}
                </SectionCard>

                {communityRows.length > 0 && (
                  <SectionCard
                    title="30-Day Activity Summary"
                    subtitle="Completed trips and family circle coverage"
                  >
                    {communityRows.slice(0, 4).map((row: any, idx: number) => (
                      <View key={idx} style={[styles.activityRow, idx === 0 && { borderTopWidth: 0, paddingTop: 0 }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.activityName}>{row.userName}</Text>
                          <Text style={styles.activitySub}>
                            {row.completedTripsCount} completed • {row.contactsCount} family contacts
                          </Text>
                        </View>
                        <Text style={styles.activityKm}>{row.totalDistanceKm} km</Text>
                      </View>
                    ))}
                  </SectionCard>
                )}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.grayLight, width: '100%' },
  mainScrollView: { flex: 1, width: '100%' },
  scrollContent: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl },
  webScrollContent: { paddingHorizontal: 24, paddingTop: 22, paddingBottom: 110 },
  responsiveShell: { width: '100%', alignSelf: 'center' },
  webResponsiveShell: { maxWidth: 1180 },
  kpiRow: { flexDirection: 'row', gap: 12, marginBottom: SPACING.md, flexWrap: 'wrap' },
  kpiCard: {
    flex: 1,
    minWidth: 110,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    ...SHADOWS.subtle,
  },
  kpiValue: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  kpiLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginTop: 2 },
  webColumnsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  webLeftCol: { flex: 0.95, minWidth: 0 },
  webRightCol: { flex: 1.25, minWidth: 0 },
  planPill: {
    backgroundColor: COLORS.brandGreenSoft,
    borderColor: COLORS.brandGreenMuted,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  planPillText: { fontSize: 11, fontWeight: '800', color: COLORS.brandGreenDark },
  perksList: { gap: 8 },
  perkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  perkText: { fontSize: 13.5, color: COLORS.textSecondary },
  activeBanner: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.brandGreenSoft,
    borderColor: COLORS.brandGreenMuted,
    borderWidth: 1,
    padding: 12,
    borderRadius: RADIUS.md,
  },
  activeBannerText: { fontSize: 13, fontWeight: '700', color: COLORS.brandGreenDark },
  modeRow: { marginBottom: 14 },
  modeHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  modeTitle: { fontSize: 13.5, fontWeight: '700', color: COLORS.textPrimary },
  modeMeta: { fontSize: 12.5, color: COLORS.textSecondary },
  barTrack: {
    height: 8,
    backgroundColor: COLORS.bgSecondary,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
  },
  barFill: { height: '100%', backgroundColor: COLORS.brandGreen, borderRadius: RADIUS.full },
  emptyText: { fontSize: 13.5, color: COLORS.textSecondary, lineHeight: 20 },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.grayBorder,
  },
  activityName: { fontSize: 13.5, fontWeight: '700', color: COLORS.textPrimary },
  activitySub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  activityKm: { fontSize: 13.5, fontWeight: '700', color: COLORS.brandGreenDark },
});
