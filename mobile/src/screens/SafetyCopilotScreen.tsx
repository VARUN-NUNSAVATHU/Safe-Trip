import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../utils/theme';
import { useSafeRoute, useAppTheme } from '../hooks/useSafeRouteState';
import { API_BASE_URL } from '../services/apiConfig';
import { authService } from '../services/authService';
import { WebHeader } from '../components/WebHeader';
import { ScreenHeader } from '../components/ScreenHeader';
import { SafeButton } from '../components/SafeButton';
import { LoadingState } from '../components/ui/LoadingState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { SectionCard } from '../components/ui/SectionCard';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { speakSafetyMessage } from '../utils/speechService';

type Props = NativeStackScreenProps<RootStackParamList, 'SafetyCopilot'>;

const TRANSPORT_OPTIONS: Array<{
  id: 'Car' | 'Transit' | 'Walking' | 'Bicycle';
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  { id: 'Car', label: 'Car / Cab', icon: 'car-sport-outline' },
  { id: 'Transit', label: 'Bus / Metro', icon: 'bus-outline' },
  { id: 'Bicycle', label: 'Two-Wheeler', icon: 'bicycle-outline' },
  { id: 'Walking', label: 'Walking', icon: 'walk-outline' },
];

export const SafetyCopilotScreen: React.FC<Props> = ({ navigation }) => {
  const { isDesktopWeb, isWideDesktop } = useResponsiveLayout();
  const { colors } = useAppTheme();
  const { homeZone, destinations, settings, updateAccessibility } = useSafeRoute();
  const wheelchairPriority = settings.accessibility.wheelchairFriendlyMode;

  const [destinationName, setDestinationName] = useState(
    destinations[0]?.name || 'KL University Campus'
  );
  const [transportMode, setTransportMode] = useState<'Car' | 'Transit' | 'Walking' | 'Bicycle'>('Car');
  const [distanceKm, setDistanceKm] = useState(
    destinations[0]?.distanceKm ? String(destinations[0].distanceKm) : '8.5'
  );
  const [userQuery, setUserQuery] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<any | null>(null);
  const [liveBriefing, setLiveBriefing] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const runSafetyAnalysis = async () => {
    if (!destinationName.trim()) {
      setError('Enter a destination name to run a safety check.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setError(null);

    try {
      const token = await authService.getStoredToken();
      const matchedDest = destinations.find(
        (d) => d.name.toLowerCase() === destinationName.trim().toLowerCase()
      );

      const res = await fetch(`${API_BASE_URL}/ai/safety-advice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
        body: JSON.stringify({
          originName: homeZone.name || 'Home Safe Zone',
          originLat: homeZone.latitude || 16.4614,
          originLon: homeZone.longitude || 80.5069,
          destinationName: destinationName.trim(),
          destinationLat: matchedDest?.latitude || 16.5062,
          destinationLon: matchedDest?.longitude || 80.648,
          transportMode,
          distanceKm: Number(distanceKm) || 5.0,
          wheelchairFriendly: wheelchairPriority,
          userQuery: userQuery.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Unable to check route safety right now.');
      }

      setPlan(json.data);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Unable to reach SafeTrip servers. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const runLiveBriefing = async () => {
    setIsStreaming(true);
    setLiveBriefing('');
    setError(null);

    try {
      const url = `${API_BASE_URL}/ai/stream-briefing?destination=${encodeURIComponent(
        destinationName || 'your destination'
      )}&distanceKm=${encodeURIComponent(distanceKm || '5')}`;
      const res = await fetch(url);
      if (!res.ok || !res.body) {
        throw new Error('Live briefing is currently unavailable.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const evt = JSON.parse(line.slice(6));
              if (evt.token) {
                setLiveBriefing((prev) => prev + evt.token);
              }
            } catch {}
          }
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to stream route briefing.');
    } finally {
      setIsStreaming(false);
    }
  };

  const getRiskBadgeStyle = (risk?: string) => {
    if (risk === 'HIGH' || risk === 'CRITICAL') {
      return { bg: COLORS.warningSoft, border: COLORS.warningBorder, text: COLORS.warningOrangeDark };
    }
    if (risk === 'MODERATE') {
      return { bg: '#FEF9C3', border: '#FDE047', text: '#854D0E' };
    }
    return { bg: COLORS.brandGreenSoft, border: COLORS.brandGreenMuted, text: COLORS.brandGreenDark };
  };

  const riskPalette = getRiskBadgeStyle(plan?.riskLevel);

  return (
    <View style={[styles.container, { backgroundColor: colors.porcelain }]}>
      <WebHeader activeRoute="SafetyCopilot" title="Route Safety Check" />
      <ScrollView
        style={styles.mainScrollView}
        contentContainerStyle={[styles.scrollContent, isDesktopWeb && styles.webScrollContent]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.responsiveShell, isDesktopWeb && styles.webResponsiveShell]}>
          {!isDesktopWeb && (
            <ScreenHeader
              title="Route Safety Check"
              subtitle="Live weather, precautions & nearby emergency help"
              showBack
              onBack={() => navigation.goBack()}
            />
          )}

          {/* Hero Banner on Desktop Web matching HomeScreen language */}
          {isDesktopWeb && (
            <View style={[styles.heroCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
              <View style={{ flex: 1 }}>
                <View style={[styles.heroChip, { backgroundColor: colors.coralSoft }]}>
                  <Ionicons name="shield-checkmark" size={13} color={colors.coral} />
                  <Text style={[styles.heroChipText, { color: colors.coral }]}>Pre-Trip Safety Advisor</Text>
                </View>
                <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>Check conditions before you leave</Text>
                <Text style={[styles.heroSubtext, { color: colors.textSecondary }]}>
                  Review live weather along your route, safety recommendations for your travel mode, and nearest police or medical stations.
                </Text>
              </View>
            </View>
          )}

          {error && (
            <ErrorBanner
              title="Route Check Notice"
              message={error}
              onRetry={runSafetyAnalysis}
              onDismiss={() => setError(null)}
            />
          )}

          <View style={isWideDesktop ? styles.webColumnsRow : undefined}>
            {/* Left Column: Route Form */}
            <View style={isWideDesktop ? styles.webLeftCol : undefined}>
              <SectionCard
                title="Trip Details"
                subtitle={`Departing from ${homeZone.name || 'Home Safe Zone'}`}
              >
                {destinations.length > 0 && (
                  <View style={styles.quickPickRow}>
                    {destinations.slice(0, 3).map((dest) => {
                      const selected = destinationName.toLowerCase() === dest.name.toLowerCase();
                      return (
                        <TouchableOpacity
                          key={dest.id}
                          onPress={() => {
                            setDestinationName(dest.name);
                            if (dest.distanceKm) setDistanceKm(String(dest.distanceKm));
                          }}
                          style={[styles.quickPickChip, selected && styles.quickPickChipActive]}
                        >
                          <Text style={[styles.quickPickText, selected && styles.quickPickTextActive]}>
                            {dest.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                <Text style={[styles.label, { color: colors.textPrimary }]}>Destination</Text>
                <TextInput
                  value={destinationName}
                  onChangeText={setDestinationName}
                  placeholder="Where are you heading?"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.graySubtle, borderColor: colors.sand, color: colors.textPrimary }]}
                />

                <Text style={[styles.label, { color: colors.textPrimary }]}>Travel Mode</Text>
                <View style={styles.modeGrid}>
                  {TRANSPORT_OPTIONS.map((m) => {
                    const active = transportMode === m.id;
                    return (
                      <TouchableOpacity
                        key={m.id}
                        onPress={() => setTransportMode(m.id)}
                        style={[
                          styles.modeCard,
                          { backgroundColor: colors.graySubtle, borderColor: colors.sand },
                          active && { backgroundColor: colors.coralSoft, borderColor: colors.coral },
                        ]}
                      >
                        <Ionicons
                          name={m.icon}
                          size={18}
                          color={active ? colors.coral : colors.textSecondary}
                        />
                        <Text style={[styles.modeLabel, { color: colors.textPrimary }, active && { color: colors.coral }]}>{m.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.label, { color: colors.textPrimary }]}>Estimated Distance (km)</Text>
                <TextInput
                  value={distanceKm}
                  onChangeText={setDistanceKm}
                  keyboardType="numeric"
                  placeholder="8.5"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.graySubtle, borderColor: colors.sand, color: colors.textPrimary }]}
                />

                <Text style={[styles.label, { color: colors.textPrimary }]}>Specific Question (Optional)</Text>
                <TextInput
                  value={userQuery}
                  onChangeText={setUserQuery}
                  placeholder="e.g., Walking back around 10:30 PM"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.graySubtle, borderColor: colors.sand, color: colors.textPrimary }]}
                />

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => updateAccessibility({ wheelchairFriendlyMode: !wheelchairPriority })}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: wheelchairPriority }}
                  accessibilityLabel="Step-free and wheelchair accessible priority"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: wheelchairPriority ? colors.coralSoft : colors.porcelain,
                    borderWidth: 1,
                    borderColor: wheelchairPriority ? colors.coral : colors.sand,
                    borderRadius: RADIUS.md,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    marginBottom: SPACING.md,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                    <Ionicons
                      name="accessibility-outline"
                      size={18}
                      color={wheelchairPriority ? colors.coral : colors.textSecondary}
                    />
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textPrimary }}>
                      Step-free / Wheelchair priority
                    </Text>
                  </View>
                  <Ionicons
                    name={wheelchairPriority ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={wheelchairPriority ? colors.coral : colors.textMuted}
                  />
                </TouchableOpacity>

                <View style={styles.actionsStack}>
                  <SafeButton
                    title={isLoading ? 'Checking Route...' : 'Check Route Safety'}
                    variant="teal"
                    onPress={runSafetyAnalysis}
                    disabled={isLoading}
                    icon={<Ionicons name="shield-checkmark" size={16} color={COLORS.white} />}
                  />
                  <SafeButton
                    title={isStreaming ? 'Generating Briefing...' : 'Quick Voice Briefing'}
                    variant="outline"
                    onPress={runLiveBriefing}
                    disabled={isStreaming}
                    icon={<Ionicons name="volume-high-outline" size={16} color={COLORS.textPrimary} />}
                  />
                </View>
              </SectionCard>
            </View>

            {/* Right Column: Live Results */}
            <View style={isWideDesktop ? styles.webRightCol : undefined}>
              {isLoading && <LoadingState message="Checking weather, route conditions & nearby emergency services..." />}

              {liveBriefing ? (
                <SectionCard title="Quick Departure Briefing" subtitle="Live summary for your trip">
                  <Text style={styles.briefingText}>{liveBriefing}</Text>
                </SectionCard>
              ) : null}

              {plan && !isLoading ? (
                <>
                  <SectionCard
                    title="Safety Assessment"
                    subtitle={plan.routeSummary}
                    rightSlot={
                      <View
                        style={[
                          styles.riskBadge,
                          { backgroundColor: riskPalette.bg, borderColor: riskPalette.border },
                        ]}
                      >
                        <Text style={[styles.riskBadgeText, { color: riskPalette.text }]}>
                          {plan.safetyScore}/100 • {plan.riskLevel}
                        </Text>
                      </View>
                    }
                  >
                    {plan.weatherCondition && (
                      <View style={styles.weatherStrip}>
                        <Ionicons
                          name={plan.weatherCondition.safeToTravel ? 'partly-sunny-outline' : 'rainy-outline'}
                          size={20}
                          color={plan.weatherCondition.safeToTravel ? COLORS.brandGreenDark : COLORS.warningOrangeDark}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.weatherTitle}>
                            {plan.weatherCondition.status}
                            {typeof plan.weatherCondition.temperatureC === 'number'
                              ? ` • ${plan.weatherCondition.temperatureC}°C`
                              : ''}
                          </Text>
                          {plan.weatherCondition.cautionNote ? (
                            <Text style={styles.weatherNote}>{plan.weatherCondition.cautionNote}</Text>
                          ) : null}
                        </View>
                      </View>
                    )}

                    <Text style={styles.listHeading}>Route Advisories</Text>
                    {(plan.advisories || []).map((item: string, idx: number) => (
                      <View key={idx} style={styles.listRow}>
                        <Ionicons name="information-circle-outline" size={16} color={COLORS.brandGreen} style={{ marginTop: 2 }} />
                        <Text style={styles.listText}>{item}</Text>
                      </View>
                    ))}

                    <Text style={styles.listHeading}>Recommended Precautions</Text>
                    {(plan.recommendedPrecautions || []).map((item: string, idx: number) => (
                      <View key={idx} style={styles.listRow}>
                        <Ionicons name="checkmark-circle" size={16} color={COLORS.brandGreen} style={{ marginTop: 2 }} />
                        <Text style={styles.listText}>{item}</Text>
                      </View>
                    ))}

                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() =>
                        speakSafetyMessage(
                          `${plan.routeSummary}. Safety score ${plan.safetyScore} out of 100. ${(plan.advisories || []).slice(0, 2).join('. ')}`,
                          true
                        )
                      }
                      accessibilityRole="button"
                      accessibilityLabel="Listen to safety summary aloud"
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        marginTop: 12,
                        paddingVertical: 10,
                        borderRadius: RADIUS.full,
                        backgroundColor: COLORS.brandGreenSoft,
                        borderWidth: 1,
                        borderColor: COLORS.borderGreen,
                      }}
                    >
                      <Ionicons name="volume-high" size={16} color={COLORS.brandGreenDark} />
                      <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.brandGreenDark }}>
                        Listen to Safety Summary
                      </Text>
                    </TouchableOpacity>
                  </SectionCard>

                  <SectionCard
                    title="Nearby Emergency Help"
                    subtitle="Verified stations and trauma centers near your destination"
                  >
                    {(plan.emergencyServicesNearby || []).map((svc: any, idx: number) => (
                      <View key={idx} style={[styles.svcRow, idx === 0 && { borderTopWidth: 0, paddingTop: 0 }]}>
                        <View style={styles.svcIcon}>
                          <Ionicons
                            name={svc.type === 'Hospital' ? 'medkit-outline' : 'shield-outline'}
                            size={16}
                            color={COLORS.brandGreenDark}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.svcName}>{svc.name}</Text>
                          <Text style={styles.svcMeta}>
                            {svc.type} • {svc.distanceKm} km away
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => Linking.openURL(`tel:${String(svc.contact).split('/')[0].trim()}`).catch(() => {})}
                          style={styles.callChip}
                        >
                          <Ionicons name="call-outline" size={13} color={COLORS.brandGreenDark} />
                          <Text style={styles.callChipText}>{svc.contact}</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </SectionCard>
                </>
              ) : (
                !isLoading && (
                  <SectionCard
                    title="Ready when you are"
                    subtitle="Select a destination and travel mode to view live route conditions, weather alerts, and nearby emergency contacts."
                  >
                    <View style={styles.emptyBox}>
                      <Ionicons name="shield-checkmark-outline" size={40} color={COLORS.brandGreen} />
                      <Text style={styles.emptyText}>
                        Tap "Check Route Safety" to run a pre-trip assessment.
                      </Text>
                    </View>
                  </SectionCard>
                )
              )}
            </View>
          </View>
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
  heroCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    ...SHADOWS.subtle,
  },
  heroChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.brandGreenSoft,
    borderColor: COLORS.brandGreenMuted,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    marginBottom: 10,
  },
  heroChipText: { fontSize: 11.5, fontWeight: '700', color: COLORS.brandGreenDark },
  heroTitle: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 6 },
  heroSubtext: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20, maxWidth: 680 },
  webColumnsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  webLeftCol: { flex: 0.95, minWidth: 0 },
  webRightCol: { flex: 1.25, minWidth: 0 },
  quickPickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  quickPickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
  },
  quickPickChipActive: { backgroundColor: COLORS.brandGreenSoft, borderColor: COLORS.brandGreen },
  quickPickText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  quickPickTextActive: { color: COLORS.brandGreenDark, fontWeight: '700' },
  label: { fontSize: 12.5, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
  },
  modeCardActive: { backgroundColor: COLORS.brandGreenSoft, borderColor: COLORS.brandGreen },
  modeLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  modeLabelActive: { color: COLORS.brandGreenDark, fontWeight: '700' },
  actionsStack: { gap: 10, marginTop: 18 },
  briefingText: { fontSize: 14, color: COLORS.textPrimary, lineHeight: 22 },
  riskBadge: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  riskBadgeText: { fontSize: 12, fontWeight: '800' },
  weatherStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    padding: 12,
    borderRadius: RADIUS.md,
    marginBottom: 12,
  },
  weatherTitle: { fontSize: 13.5, fontWeight: '700', color: COLORS.textPrimary },
  weatherNote: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  listHeading: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary, marginTop: 10, marginBottom: 6 },
  listRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  listText: { flex: 1, fontSize: 13.5, color: COLORS.textSecondary, lineHeight: 20 },
  svcRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.grayBorder,
  },
  svcIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.brandGreenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svcName: { fontSize: 13.5, fontWeight: '700', color: COLORS.textPrimary },
  svcMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  callChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.brandGreenSoft,
    borderColor: COLORS.brandGreenMuted,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  callChipText: { fontSize: 12, fontWeight: '700', color: COLORS.brandGreenDark },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 10,
  },
  emptyText: { fontSize: 13.5, color: COLORS.textSecondary, textAlign: 'center' },
});
