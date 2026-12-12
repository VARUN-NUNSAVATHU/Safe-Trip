import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
  Platform,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../utils/theme';
import { useSafeRoute, useAppTheme } from '../hooks/useSafeRouteState';
import { ScreenHeader } from '../components/ScreenHeader';
import { SafeButton } from '../components/SafeButton';
import { ActiveJourneyMap } from '../components/ActiveJourneyMap';
import { WebHeader } from '../components/WebHeader';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { locationService } from '../services/locationService';
import { socketClient } from '../services/socketClient';
import { API_BASE_URL } from '../services/apiConfig';
import { authService } from '../services/authService';
import { formatTelemetryTimestamp, scheduleMicrotaskFlush } from '../utils/asyncHelpers';
import { speakSafetyMessage, triggerAssistiveHaptic } from '../utils/speechService';

type Props = NativeStackScreenProps<RootStackParamList, 'ActiveTrip'>;

export const ActiveTripScreen: React.FC<Props> = ({ navigation }) => {
  const { isDesktopWeb, isWideDesktop } = useResponsiveLayout();
  const { colors } = useAppTheme();
  const {
    homeZone,
    activeTrip,
    contacts,
    completeActiveTrip,
    cancelActiveTrip,
    locationTrackingError,
    retryLocationTracking,
    clearLocationError,
    lastCompletedTripDetails,
    clearCompletedTripDetails,
    updateActiveTripLocation,
    advanceTripSimulation,
    settings,
  } = useSafeRoute();

  const accessPrefs = settings.accessibility;
  const isLargeTargets = accessPrefs.largeTouchTargets || accessPrefs.highContrastMode;
  const primaryEmergencyContact = contacts.find((c) => c.isEmergencyContact) || contacts[0] || null;

  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showEmergencyNotice, setShowEmergencyNotice] = useState(false);
  const [sosFlashPhase, setSosFlashPhase] = useState(false);
  const [showRouteSimulator, setShowRouteSimulator] = useState(false);
  const [isRefreshingLocation, setIsRefreshingLocation] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);
  const [checkInPromptVisible, setCheckInPromptVisible] = useState(false);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [checkInConfirmed, setCheckInConfirmed] = useState(false);
  const lastSpokenMilestoneRef = useRef<number>(0);

  // Automated destination arrival listener: seamlessly navigates to TripCompleted
  useEffect(() => {
    if (lastCompletedTripDetails) {
      const details = { ...lastCompletedTripDetails };
      clearCompletedTripDetails();
      navigation.replace('TripCompleted', {
        tripDetails: details,
      });
    }
  }, [lastCompletedTripDetails, navigation, clearCompletedTripDetails]);

  // Live timer for elapsed trip time
  useEffect(() => {
    if (!activeTrip) return;

    const startMs = new Date(activeTrip.startTime || activeTrip.startedAt).getTime();

    const updateTimer = () => {
      const diffMs = Math.max(Date.now() - startMs, 0);
      const totalSec = Math.floor(diffMs / 1000);
      setElapsedMinutes(Math.floor(totalSec / 60));
      setElapsedSeconds(totalSec % 60);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [activeTrip]);

  // Real-time WebSocket room subscription for live telemetry & SOS alerts
  useEffect(() => {
    if (!activeTrip?.id) return;
    const tripId = activeTrip.id;
    let activeSocket: any = null;

    socketClient
      .joinTripRoom(tripId)
      .then((socket) => {
        activeSocket = socket;
        socket.on('trip:sos', () => {
          setShowEmergencyNotice(true);
        });
        socket.on('trip:stale_warning', () => {
          setCheckInPromptVisible(true);
        });
      })
      .catch(() => { });

    return () => {
      activeSocket?.off('trip:sos');
      activeSocket?.off('trip:stale_warning');
      socketClient.leaveTripRoom(tripId);
    };
  }, [activeTrip?.id]);

  // Surface a calm check-in prompt if journey exceeds expected ETA by >5 minutes
  useEffect(() => {
    if (!activeTrip || checkInConfirmed) return;
    if (elapsedMinutes >= (activeTrip.estimatedArrivalMinutes || 25) + 5) {
      setCheckInPromptVisible(true);
    }
  }, [activeTrip, elapsedMinutes, checkInConfirmed]);

  // Spoken milestone feedback for hands-free & visually impaired travelers
  useEffect(() => {
    if (!activeTrip?.id) {
      lastSpokenMilestoneRef.current = 0;
      return;
    }
    if (!accessPrefs.voiceGuidanceEnabled) return;

    const pct = activeTrip.journeyProgressPercent || 0;
    const milestone = [75, 50, 25].find((m) => pct >= m);
    if (milestone && milestone > lastSpokenMilestoneRef.current) {
      lastSpokenMilestoneRef.current = milestone;
      const minsLeft = Math.max((activeTrip.estimatedArrivalMinutes || 25) - elapsedMinutes, 1);
      speakSafetyMessage(
        `${milestone} percent complete toward ${activeTrip.destination.name}. About ${minsLeft} minutes remaining.`,
        true
      );
    }
  }, [
    activeTrip?.id,
    activeTrip?.journeyProgressPercent,
    activeTrip?.destination?.name,
    activeTrip?.estimatedArrivalMinutes,
    elapsedMinutes,
    accessPrefs.voiceGuidanceEnabled,
  ]);

  // Visual pulse feedback during active SOS alerts (accessible visual alert cue)
  useEffect(() => {
    if (!showEmergencyNotice || !accessPrefs.visualFlashAlerts) {
      setSosFlashPhase(false);
      return;
    }
    const timer = setInterval(() => {
      setSosFlashPhase((prev) => !prev);
    }, 550);
    return () => clearInterval(timer);
  }, [showEmergencyNotice, accessPrefs.visualFlashAlerts]);

  // Stream live GPS location pings over WebSocket whenever position updates
  useEffect(() => {
    if (!activeTrip?.id || !activeTrip.currentLocation) return;
    const loc = activeTrip.currentLocation;
    const tripId = activeTrip.id;
    scheduleMicrotaskFlush(() => {
      socketClient.emitLocationPing({
        tripId,
        latitude: loc.latitude,
        longitude: loc.longitude,
        address: loc.address,
        accuracy: loc.accuracy ?? undefined,
      });
    });
  }, [
    activeTrip?.id,
    activeTrip?.currentLocation?.latitude,
    activeTrip?.currentLocation?.longitude,
  ]);

  if (!activeTrip) {
    return (
      <View style={[styles.container, { backgroundColor: colors.porcelain }]}>
        <WebHeader
          activeRoute="ActiveTrip"
          title="Live Journey Tracking"
          subtitle="No active trip currently in progress"
        />
        <View style={[styles.responsiveShell, isDesktopWeb && styles.webResponsiveShell]}>
          {!isDesktopWeb && (
            <ScreenHeader
              title="Active Journey"
              subtitle="No active trip in progress"
              showBack
              onBack={() => navigation.navigate('MainTabs')}
            />
          )}
          <View style={[styles.noActiveContainer, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
            <Ionicons name="shield-outline" size={54} color={colors.textMuted} />
            <Text style={[styles.noActiveTitle, { color: colors.textPrimary }]}>No Trip Currently Active</Text>
            <Text style={[styles.noActiveSubtitle, { color: colors.textSecondary }]}>
              Start a trip from Home to activate live GPS tracking and safeguard your journey.
            </Text>
            <SafeButton
              title="Start a New Trip"
              variant="teal"
              size="lg"
              onPress={() => navigation.navigate('StartTrip', {})}
              icon={<Ionicons name="paper-plane" size={18} color={COLORS.white} />}
              style={{ marginTop: SPACING.lg }}
            />
          </View>
        </View>
      </View>
    );
  }

  // Format start time
  const formattedStartTime = formatTelemetryTimestamp(activeTrip.startTime || activeTrip.startedAt);

  // Calculate remaining minutes and expected arrival time
  const totalEstMinutes = activeTrip.estimatedArrivalMinutes || 25;
  const progressPercent = Math.min(Math.max(activeTrip.journeyProgressPercent || 5, 5), 100);
  const remainingMinutes = Math.max(totalEstMinutes - elapsedMinutes, 1);
  const expectedArrivalDate = new Date(Date.now() + remainingMinutes * 60 * 1000);
  const formattedArrivalTime = expectedArrivalDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Sanitize distance display only if coords are missing
  const destLat = typeof activeTrip.destination.latitude === 'number' && activeTrip.destination.latitude !== 0 ? activeTrip.destination.latitude : 16.5062;
  const destLon = typeof activeTrip.destination.longitude === 'number' && activeTrip.destination.longitude !== 0 ? activeTrip.destination.longitude : 80.648;
  const displayDistanceKm = activeTrip.distanceRemainingKm > 0
    ? activeTrip.distanceRemainingKm
    : Math.max(
      locationService.calculateDistanceKm(
        activeTrip.currentLocation?.latitude || 16.4613,
        activeTrip.currentLocation?.longitude || 80.5069,
        destLat,
        destLon
      ),
      0.5
    );

  // Manual GPS refresh trigger with live activeTrip state update
  const handleManualRefreshLocation = async () => {
    setIsRefreshingLocation(true);
    try {
      const res = await locationService.getCurrentLocation();
      const point = {
        name: res.address?.split(',')[0] || 'Current Location',
        latitude: res.latitude,
        longitude: res.longitude,
        address: res.address,
        accuracy: res.accuracy,
        timestamp: res.timestamp,
      };
      updateActiveTripLocation(point);
      await retryLocationTracking();
    } catch (err) {
      console.warn('Manual GPS refresh error:', err);
    } finally {
      setTimeout(() => setIsRefreshingLocation(false), 500);
    }
  };

  // Share Live Ride (links to Server-Side Rendered Live Family Tracker with clipboard fallback on Desktop Web)
  const handleShareLiveRide = async () => {
    const liveUrl = socketClient.getLiveTrackerUrl(activeTrip.id || 'current');
    const shareMessage = `I am travelling to ${activeTrip.destination.name}. Expected arrival: ${formattedArrivalTime}. Track my live journey on SafeTrip: ${liveUrl}`;

    let shared = false;
    try {
      if (Platform.OS !== 'web' || (typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function')) {
        await Share.share({
          title: 'SafeTrip Live Ride Tracking',
          message: shareMessage,
        });
        shared = true;
      }
    } catch {
      // Fall back to clipboard on desktop web
    }

    if (!shared && Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(liveUrl).catch(() => { });
      shared = true;
    }

    if (shared) {
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 3000);
    }
  };

  const handleOpenLiveTrackerPreview = () => {
    const liveUrl = socketClient.getLiveTrackerUrl(activeTrip.id || 'current');
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(liveUrl, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(liveUrl).catch(() => { });
    }
  };

  // Confirm traveler is safe and extend ETA by 15 minutes
  const handleSafetyCheckIn = async () => {
    if (!activeTrip?.id || isCheckingIn) return;
    setIsCheckingIn(true);
    try {
      const token = await authService.getStoredToken();
      if (token) {
        await fetch(`${API_BASE_URL}/trips/${activeTrip.id}/checkin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ extraMinutes: 15 }),
        });
      }
      setCheckInPromptVisible(false);
      setCheckInConfirmed(true);
    } catch {
      setCheckInPromptVisible(false);
    } finally {
      setIsCheckingIn(false);
    }
  };

  const handleCallTrustedContact = (phone?: string) => {
    const cleaned = (phone || '').replace(/[^\d+]/g, '');
    if (!cleaned) return;
    Linking.openURL(`tel:${cleaned}`).catch(() => { });
  };

  const handleSendEmergencySms = (phone?: string) => {
    const cleaned = (phone || '').replace(/[^\d+]/g, '');
    const lat = activeTrip.currentLocation?.latitude?.toFixed(5) || '0';
    const lon = activeTrip.currentLocation?.longitude?.toFixed(5) || '0';
    const liveUrl = socketClient.getLiveTrackerUrl(activeTrip.id || 'current');
    const smsBody = encodeURIComponent(
      `Safe-Trip Alert: Heading to ${activeTrip.destination.name}. Live GPS: https://maps.google.com/?q=${lat},${lon} • Live Tracker: ${liveUrl}`
    );
    const separator = Platform.OS === 'ios' ? '&' : '?';
    const target = cleaned ? `sms:${cleaned}${separator}body=${smsBody}` : `sms:${separator}body=${smsBody}`;
    Linking.openURL(target).catch(() => { });
  };

  // Trigger real Emergency SOS broadcast via backend REST + WebSocket
  const handleTriggerSOS = async () => {
    setShowEmergencyNotice(true);
    triggerAssistiveHaptic('emergency', settings.vibrationEnabled);
    speakSafetyMessage(
      'Emergency SOS activated. Your live GPS coordinates are being shared with family contacts.',
      accessPrefs.voiceGuidanceEnabled
    );
    try {
      const token = await authService.getStoredToken();
      if (token && activeTrip?.id) {
        await fetch(`${API_BASE_URL}/trips/${activeTrip.id}/sos`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            latitude: activeTrip.currentLocation?.latitude,
            longitude: activeTrip.currentLocation?.longitude,
            note: 'Emergency SOS triggered from ActiveTripScreen',
          }),
        });
      }
    } catch {
      // Notice remains visible even offline
    }
  };

  // Stop Trip: Option 1 - Reached Safely
  const handleStopTripReachedSafely = async () => {
    if (!activeTrip || isCompleting) return;
    setIsCompleting(true);
    const destName = activeTrip.destination.name;
    const elapsed = elapsedMinutes > 0 ? elapsedMinutes : 1;
    const distanceKm = displayDistanceKm || 15.8;

    await completeActiveTrip();
    setIsCompleting(false);
    navigation.replace('TripCompleted', {
      tripDetails: {
        destinationName: destName,
        elapsedMinutes: elapsed,
        distanceKm,
      },
    });
  };

  // Stop Trip: Option 2 - Cancel Trip
  const handleStopTripCancel = async () => {
    setIsCancelling(true);
    await cancelActiveTrip();
    setIsCancelling(false);
    navigation.replace('MainTabs');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.porcelain }]}>
      <WebHeader
        activeRoute="ActiveTrip"
        title={`Live Journey to ${activeTrip.destination.name}`}
        subtitle="Real-time GPS telemetry & automatic family protection"
      />
      <ScrollView
        style={styles.mainScrollView}
        contentContainerStyle={[styles.scrollContent, isDesktopWeb && styles.webScrollContent]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.responsiveShell, isDesktopWeb && styles.webResponsiveShell]}>
          {!isDesktopWeb && (
            <ScreenHeader
              title="Active Journey"
              subtitle="Live GPS tracking & family safeguard"
              showBack
              onBack={() => navigation.navigate('MainTabs')}
            />
          )}
          {/* Error Banner if any */}
          {locationTrackingError && (
            <View style={styles.errorBannerCard}>
              <View style={styles.errorHeaderRow}>
                <Ionicons name="warning" size={20} color={COLORS.warningOrange} />
                <Text style={styles.errorTitle}>
                  {locationTrackingError.type === 'GPS_DISABLED'
                    ? 'Device GPS is Disabled'
                    : locationTrackingError.type === 'PERMISSION_DENIED'
                      ? 'Location Permission Denied'
                      : 'Location Tracking Issue'}
                </Text>
              </View>
              <Text style={styles.errorMessage}>{locationTrackingError.message}</Text>
              <View style={styles.errorActionsRow}>
                {locationTrackingError.type === 'PERMISSION_DENIED' ? (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => locationService.openSettings()}
                    style={styles.errorActionBtn}
                  >
                    <Text style={styles.errorActionBtnText}>Open Device Settings</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={retryLocationTracking}
                    style={styles.errorActionBtn}
                  >
                    <Text style={styles.errorActionBtnText}>Retry GPS Connection</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity activeOpacity={0.7} onPress={clearLocationError} style={styles.dismissErrorBtn}>
                  <Text style={styles.dismissErrorText}>Dismiss</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={isWideDesktop ? styles.webColumnsRow : undefined}>
            <View style={isWideDesktop ? styles.webLeftCol : undefined}>
              {/* ========================================================
              0. LIVE GOOGLE MAP INTERACTIVE NAVIGATION
             ======================================================== */}
              <ActiveJourneyMap
                origin={{
                  latitude: activeTrip.startLocation?.latitude || homeZone.latitude || 16.4614,
                  longitude: activeTrip.startLocation?.longitude || homeZone.longitude || 80.5069,
                  name: activeTrip.startLocation?.name || homeZone.name || 'Home Zone (Departure)',
                  address: activeTrip.startLocation?.address || homeZone.address || 'Departure Point',
                }}
                destination={{
                  latitude: destLat,
                  longitude: destLon,
                  name: activeTrip.destination.name,
                  address: activeTrip.destination.address,
                }}
                currentLocation={activeTrip.currentLocation}
                progressPercent={progressPercent}
                transportMode={activeTrip.transportMode}
                remainingMinutes={remainingMinutes}
                remainingDistanceKm={parseFloat(displayDistanceKm.toFixed(1))}
                routePath={activeTrip.routePath}
                height={isWideDesktop ? 450 : 380}
              />
            </View>

            <View style={isWideDesktop ? styles.webRightCol : undefined}>

              {/* ========================================================
              1. CHARCOAL JOURNEY CONTROL PANEL (SANDSTONE SIGNATURE)
             ======================================================== */}
              <View style={styles.journeyCockpitCard}>
                {/* Header Route & Status Row */}
                <View style={styles.cockpitHeaderRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.destMainTitle} numberOfLines={1}>
                      {activeTrip.startLocation?.name || homeZone.name || 'Home'} → {activeTrip.destination.name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                      <View style={styles.pulseDotGreen} />
                      <Text style={styles.statusBadgeText}>Live Tracking</Text>
                      <Text style={styles.destSubAddress} numberOfLines={1}>
                        • {activeTrip.destination.address || 'Destination'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modeBadge}>
                    <Ionicons
                      name={activeTrip.transportMode === 'Bicycle' ? 'bicycle' : activeTrip.transportMode === 'Walking' ? 'walk' : 'car'}
                      size={13}
                      color={COLORS.coralLight}
                    />
                    <Text style={styles.modeBadgeText}>{activeTrip.transportMode}</Text>
                  </View>
                </View>

                {/* Graphical Journey Progress Bar */}
                <View style={styles.routeContainer}>
                  <View style={styles.routeLineBackground}>
                    <View style={[styles.routeLineProgress, { width: `${Math.min(Math.max(progressPercent, 8), 100)}%` }]} />
                  </View>
                </View>

                {/* Large Editorial ETA & Distance Row */}
                <View style={styles.arrivalClockBanner}>
                  <View style={styles.clockLeftBlock}>
                    <Text style={styles.clockMainTime}>{remainingMinutes} min</Text>
                    <Text style={styles.clockMicroLabel}>ETA • {formattedArrivalTime}</Text>
                  </View>

                  <View style={styles.clockRightBlock}>
                    <Text style={styles.clockMainTime}>{displayDistanceKm.toFixed(1)} km</Text>
                    <Text style={styles.clockMicroLabel}>REMAINING</Text>
                  </View>
                </View>

                {/* Three Tactile Controls: Share Live | SOS | End Trip */}
                <View style={styles.charcoalActionGrid}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleShareLiveRide}
                    accessibilityRole="button"
                    accessibilityLabel={shareSuccess ? 'Live trip link copied' : 'Share live ride link'}
                    style={[styles.charcoalTileBtn, isLargeTargets && { minHeight: 74 }]}
                  >
                    <Ionicons name="people-outline" size={isLargeTargets ? 22 : 19} color={COLORS.cream} />
                    <Text style={styles.charcoalTileLabel}>{shareSuccess ? 'Copied!' : 'Share Live'}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleTriggerSOS}
                    accessibilityRole="button"
                    accessibilityLabel="Emergency SOS alert"
                    style={[
                      styles.charcoalSosTileBtn,
                      isLargeTargets && { minHeight: 74, borderWidth: 2, borderColor: COLORS.cream },
                    ]}
                  >
                    <Ionicons name="call" size={isLargeTargets ? 22 : 19} color={COLORS.cream} />
                    <Text style={styles.charcoalSosLabel}>SOS</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleStopTripReachedSafely}
                    disabled={isCompleting}
                    accessibilityRole="button"
                    accessibilityLabel="End trip and confirm arrival"
                    style={[styles.charcoalTileBtn, isLargeTargets && { minHeight: 74 }]}
                  >
                    {isCompleting ? (
                      <ActivityIndicator size="small" color={COLORS.cream} />
                    ) : (
                      <>
                        <Ionicons name="flag-outline" size={isLargeTargets ? 22 : 19} color={COLORS.cream} />
                        <Text style={styles.charcoalTileLabel}>End Trip</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Secondary Telemetry Strip */}
                <View style={styles.metricsRow}>
                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>Departed</Text>
                    <Text style={styles.metricValue}>{formattedStartTime}</Text>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>Elapsed</Text>
                    <Text style={styles.metricValue}>
                      {elapsedMinutes}m {elapsedSeconds.toString().padStart(2, '0')}s
                    </Text>
                  </View>

                  <View style={styles.metricDivider} />

                  <View style={styles.metricItem}>
                    <Text style={styles.metricLabel}>Progress</Text>
                    <Text style={[styles.metricValue, { color: COLORS.coralLight }]}>{progressPercent}%</Text>
                  </View>
                </View>
              </View>

              {/* ========================================================
              2. LIVE CURRENT LOCATION CARD
             ======================================================== */}
              <View style={[styles.sectionCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.liveLocTitleWrap}>
                    <View style={styles.pulseDotGreenSolid} />
                    <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Live GPS Telemetry</Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() =>
                        speakSafetyMessage(
                          `Heading to ${activeTrip.destination.name}. ${displayDistanceKm.toFixed(1)} kilometers remaining. Estimated arrival ${formattedArrivalTime}.`,
                          true
                        )
                      }
                      accessibilityRole="button"
                      accessibilityLabel="Speak live trip status update"
                      style={[styles.refreshLocBtn, { backgroundColor: colors.coralSoft }, isLargeTargets && { minHeight: 44, paddingHorizontal: 12 }]}
                    >
                      <Ionicons name="volume-high-outline" size={14} color={colors.coral} />
                      <Text style={[styles.refreshLocText, { color: colors.coral }]}>Voice</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={handleManualRefreshLocation}
                      disabled={isRefreshingLocation}
                      style={[styles.refreshLocBtn, { backgroundColor: colors.coralSoft }]}
                    >
                      {isRefreshingLocation ? (
                        <ActivityIndicator size="small" color={colors.coral} />
                      ) : (
                        <>
                          <Ionicons name="locate" size={14} color={colors.coral} />
                          <Text style={[styles.refreshLocText, { color: colors.coral }]}>Refresh GPS</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={[styles.currentLocBox, { backgroundColor: colors.porcelain, borderColor: colors.sand }]}>
                  <View style={styles.locIconCircle}>
                    <Ionicons name="navigate-circle" size={28} color={colors.coral} />
                  </View>

                  <View style={styles.locTextColumn}>
                    <Text style={[styles.locAddressText, { color: colors.textPrimary }]} numberOfLines={2}>
                      {activeTrip.currentLocation?.address || 'Detecting current street address...'}
                    </Text>
                    <Text style={[styles.locCoordinatesText, { color: colors.coral }]}>
                      GPS: {Math.abs(activeTrip.currentLocation?.latitude || 0).toFixed(4)}°{' '}
                      {(activeTrip.currentLocation?.latitude || 0) >= 0 ? 'N' : 'S'},{' '}
                      {Math.abs(activeTrip.currentLocation?.longitude || 0).toFixed(4)}°{' '}
                      {(activeTrip.currentLocation?.longitude || 0) >= 0 ? 'E' : 'W'}
                      {activeTrip.currentLocation?.accuracy ? ` (±${Math.round(activeTrip.currentLocation.accuracy)}m)` : ''}
                    </Text>
                    <Text style={[styles.locUpdateMeta, { color: colors.textMuted }]}>
                      Status: <Text style={{ color: colors.coral, fontWeight: '800' }}>Live Active Ping</Text> •{' '}
                      {activeTrip.lastLocationUpdate}
                    </Text>
                  </View>
                </View>

                {/* Quiet optional route simulation drawer for desktop/indoor verification */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setShowRouteSimulator((prev) => !prev)}
                  accessibilityRole="button"
                  accessibilityLabel="Toggle route progress simulation controls"
                  style={[styles.simToggleHeaderBtn, { backgroundColor: colors.porcelain, borderColor: colors.sand }]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="speedometer-outline" size={14} color={colors.textSecondary} />
                    <Text style={[styles.simHintText, { color: colors.textSecondary }]}>Stationary Route Controls</Text>
                  </View>
                  <Ionicons
                    name={showRouteSimulator ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>

                {showRouteSimulator && (
                  <View style={styles.simCardWrapper}>
                    <View style={styles.simButtonsRow}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => advanceTripSimulation(20)}
                        style={styles.simStepBtn}
                      >
                        <Ionicons name="play-forward" size={14} color={COLORS.white} />
                        <Text style={styles.simStepBtnText}>Advance +20% Route</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => advanceTripSimulation(100)}
                        style={styles.simArriveBtn}
                      >
                        <Ionicons name="checkmark-done" size={14} color={COLORS.tealPrimary} />
                        <Text style={styles.simArriveBtnText}>Complete Arrival</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Safety Check-In Banner when trip runs past expected ETA */}
                {checkInPromptVisible && (
                  <View style={styles.emergencyNoticeBox}>
                    <View style={styles.emergencyNoticeHeader}>
                      <Ionicons name="time-outline" size={20} color={COLORS.warningOrange} />
                      <Text style={styles.emergencyNoticeTitle}>Running a little late?</Text>
                    </View>
                    <Text style={styles.emergencyNoticeBody}>
                      Your trip passed its estimated arrival time. Let your family circle know you are safe and add 15 minutes.
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      disabled={isCheckingIn}
                      onPress={handleSafetyCheckIn}
                      style={[styles.dismissNoticeBtn, { backgroundColor: COLORS.brandGreen, borderColor: COLORS.brandGreen }]}
                    >
                      <Text style={[styles.dismissNoticeText, { color: COLORS.white }]}>
                        {isCheckingIn ? 'Updating family...' : "I'm Safe (+15 min)"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Battery Optimization Strategy Note */}
                <View style={styles.batteryNoteBox}>
                  <Ionicons name="leaf-outline" size={16} color={COLORS.tealPrimary} style={{ marginRight: 6 }} />
                  <Text style={styles.batteryNoteText}>
                    Battery Saver Active: Coordinates poll every 8 seconds or 15 meters. Zero tracking occurs when trip is inactive.
                  </Text>
                </View>
              </View>

              {/* ========================================================
              3. FAMILY SAFEGUARD ALERT STATUS & ACTIONS
             ======================================================== */}
              <View style={[styles.familyAlertCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                <View style={styles.familyAlertHeader}>
                  <Ionicons name="shield-checkmark" size={20} color={colors.coral} />
                  <Text style={[styles.familyAlertTitle, { color: colors.textPrimary }]}>Family Safeguard Active</Text>
                </View>
                <Text style={[styles.familyAlertDesc, { color: colors.textSecondary }]}>
                  Departure notification was automatically sent to{' '}
                  <Text style={[styles.boldText, { color: colors.textPrimary }]}>{activeTrip.notifiedContacts?.join(' & ') || 'Family Contacts'}</Text> at {formattedStartTime}.
                </Text>

                <View style={styles.quickActionButtonsRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleShareLiveRide}
                    accessibilityRole="button"
                    accessibilityLabel={shareSuccess ? 'Live trip link copied' : 'Share live ride link with family'}
                    style={[
                      styles.shareRideBtn,
                      isLargeTargets && { minHeight: 56, borderWidth: 2, borderColor: '#0A0F1A' },
                    ]}
                  >
                    <Ionicons name="share-social" size={isLargeTargets ? 20 : 16} color={COLORS.tealPrimary} />
                    <Text style={[styles.shareRideBtnText, isLargeTargets && { fontSize: 15 }]}>
                      {shareSuccess ? 'Link Copied!' : 'Share Live Ride'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleTriggerSOS}
                    accessibilityRole="button"
                    accessibilityLabel="Emergency SOS alert button"
                    accessibilityHint="Sends your live GPS coordinates to emergency family contacts immediately"
                    style={[
                      styles.sosAlertBtn,
                      isLargeTargets && { minHeight: 56, borderWidth: 2.5, borderColor: '#0A0F1A' },
                    ]}
                  >
                    <Ionicons name="alert-circle" size={isLargeTargets ? 20 : 16} color={COLORS.white} />
                    <Text style={[styles.sosAlertBtnText, isLargeTargets && { fontSize: 15 }]}>Emergency SOS</Text>
                  </TouchableOpacity>
                </View>

                {primaryEmergencyContact && (
                  <View style={styles.trustedDispatchRow}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => handleCallTrustedContact(primaryEmergencyContact.phone)}
                      accessibilityRole="button"
                      accessibilityLabel={`Call ${primaryEmergencyContact.name}`}
                      style={[styles.trustedDispatchBtn, isLargeTargets && { minHeight: 50 }]}
                    >
                      <Ionicons name="call-outline" size={15} color={COLORS.charcoal} />
                      <Text style={styles.trustedDispatchText} numberOfLines={1}>
                        Call {primaryEmergencyContact.name.split(' ')[0]}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => handleSendEmergencySms(primaryEmergencyContact.phone)}
                      accessibilityRole="button"
                      accessibilityLabel={`Send live GPS SMS to ${primaryEmergencyContact.name}`}
                      style={[styles.trustedDispatchBtn, isLargeTargets && { minHeight: 50 }]}
                    >
                      <Ionicons name="chatbubble-ellipses-outline" size={15} color={COLORS.coralDark} />
                      <Text style={[styles.trustedDispatchText, { color: COLORS.coralDark }]} numberOfLines={1}>
                        SMS Live GPS
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleOpenLiveTrackerPreview}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    marginTop: 10,
                    paddingVertical: 8,
                    borderRadius: RADIUS.md,
                    backgroundColor: COLORS.bgSecondary,
                    borderWidth: 1,
                    borderColor: COLORS.grayBorder,
                  }}
                >
                  <Ionicons name="open-outline" size={14} color={COLORS.brandGreenDark} />
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: COLORS.brandGreenDark }}>
                    Preview Live Family Tracker
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Emergency SOS Notice */}
              {showEmergencyNotice && (
                <View
                  style={[
                    styles.emergencyNoticeBox,
                    accessPrefs.visualFlashAlerts && sosFlashPhase && { borderWidth: 3, borderColor: COLORS.emergencyRed },
                  ]}
                >
                  <View style={styles.emergencyNoticeHeader}>
                    <Ionicons name="warning" size={20} color={COLORS.emergencyRed} />
                    <Text style={[styles.emergencyNoticeTitle, { color: COLORS.emergencyRed }]}>
                      Emergency Alert Broadcast
                    </Text>
                  </View>
                  <Text style={styles.emergencyNoticeBody}>
                    SafeTrip has dispatched your live GPS coordinates to all emergency family contacts.
                  </Text>
                  {primaryEmergencyContact && (
                    <View style={styles.trustedDispatchRow}>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => handleCallTrustedContact(primaryEmergencyContact.phone)}
                        style={[styles.trustedDispatchBtn, { backgroundColor: COLORS.emergencyRed, borderColor: COLORS.emergencyRed }]}
                      >
                        <Ionicons name="call" size={14} color={COLORS.white} />
                        <Text style={[styles.trustedDispatchText, { color: COLORS.white }]}>
                          Call {primaryEmergencyContact.name.split(' ')[0]} Now
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => handleSendEmergencySms(primaryEmergencyContact.phone)}
                        style={styles.trustedDispatchBtn}
                      >
                        <Ionicons name="navigate-outline" size={14} color={COLORS.charcoal} />
                        <Text style={styles.trustedDispatchText}>Send GPS SMS</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setShowEmergencyNotice(false)}
                    style={styles.dismissNoticeBtn}
                  >
                    <Text style={styles.dismissNoticeText}>Dismiss Notice</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* ========================================================
              4. PRIMARY ACTIONS (STOP TRIP / CANCEL)
             ======================================================== */}
              <View style={styles.actionsContainer}>
                <SafeButton
                  title="Stop Trip (I Reached Safely)"
                  variant="teal"
                  size="lg"
                  loading={isCompleting}
                  onPress={handleStopTripReachedSafely}
                  showArrow
                  icon={<Ionicons name="checkmark-circle" size={22} color={COLORS.white} />}
                  style={styles.actionBtn}
                />

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleStopTripCancel}
                  disabled={isCancelling}
                  style={styles.stopCancelBtn}
                >
                  {isCancelling ? (
                    <ActivityIndicator size="small" color={COLORS.grayTextSecondary} />
                  ) : (
                    <>
                      <Ionicons name="stop-circle-outline" size={16} color={COLORS.grayTextSecondary} style={{ marginRight: 6 }} />
                      <Text style={styles.stopCancelBtnText}>Stop Trip & Cancel Tracking</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.porcelain,
    width: '100%',
  },
  mainScrollView: {
    flex: 1,
    width: '100%',
  },
  responsiveShell: {
    width: '100%',
    alignSelf: 'center',
  },
  webResponsiveShell: {
    maxWidth: 1220,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    paddingBottom: SPACING.xxl,
    width: '100%',
  },
  webScrollContent: {
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 110,
  },
  webColumnsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  webLeftCol: {
    flex: 1.15,
    minWidth: 0,
  },
  webRightCol: {
    flex: 1,
    minWidth: 0,
  },
  noActiveContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    marginTop: SPACING.xxl,
  },
  noActiveTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navyPrimary,
    marginTop: SPACING.md,
  },
  noActiveSubtitle: {
    fontSize: 14,
    color: COLORS.grayTextSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },

  /* Error Banner */
  errorBannerCard: {
    backgroundColor: COLORS.warningSoft,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.warningBorder,
    ...SHADOWS.subtle,
  },
  errorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  errorTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.warningOrange,
    marginLeft: 6,
  },
  errorMessage: {
    fontSize: 13,
    color: COLORS.navyPrimary,
    lineHeight: 18,
    marginVertical: 4,
  },
  errorActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 12,
  },
  errorActionBtn: {
    backgroundColor: COLORS.warningOrange,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  errorActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  dismissErrorBtn: {
    paddingVertical: 6,
  },
  dismissErrorText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.grayTextSecondary,
  },

  /* ==========================================
     CHARCOAL JOURNEY PANEL (SANDSTONE LUXURY)
     ========================================== */
  journeyCockpitCard: {
    backgroundColor: COLORS.charcoal,
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#3D475B',
    ...SHADOWS.glowCharcoal,
  },
  cockpitHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  statusBadgeActive: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(71, 116, 93, 0.28)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(134, 193, 162, 0.4)',
  },
  pulseDotGreen: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#7AC49B',
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D5EFE0',
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 253, 249, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 253, 249, 0.16)',
  },
  modeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.cream,
  },
  destHeadlineBlock: {
    marginVertical: 4,
  },
  destMainTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.cream,
    letterSpacing: -0.4,
  },
  destSubAddress: {
    fontSize: 11.5,
    color: 'rgba(255, 253, 249, 0.65)',
    flex: 1,
  },

  /* Arrival Banner inside Charcoal */
  arrivalClockBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 16,
  },
  clockLeftBlock: {
    flex: 1,
  },
  clockMicroLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 253, 249, 0.68)',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  clockMainTime: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.cream,
    letterSpacing: -0.6,
  },
  clockRightBlock: {
    alignItems: 'flex-end',
  },
  countdownBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.coralLight,
  },
  distanceBadgeText: {
    fontSize: 11.5,
    color: 'rgba(255, 253, 249, 0.68)',
    marginTop: 2,
  },

  /* Progress track inside Charcoal */
  routeContainer: {
    marginVertical: 4,
  },
  progressRowText: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 12,
    color: 'rgba(255, 253, 249, 0.68)',
    fontWeight: '600',
  },
  progressValueText: {
    fontSize: 12.5,
    color: COLORS.coralLight,
    fontWeight: '800',
  },
  routeLineBackground: {
    height: 6,
    backgroundColor: 'rgba(255, 253, 249, 0.16)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  routeLineProgress: {
    height: 6,
    backgroundColor: COLORS.coral,
    borderRadius: 3,
  },
  charcoalActionGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  charcoalTileBtn: {
    flex: 1,
    minHeight: 64,
    borderRadius: RADIUS.lg,
    backgroundColor: '#3D475B',
    borderWidth: 1,
    borderColor: 'rgba(255, 253, 249, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
  },
  charcoalTileLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
  charcoalSosTileBtn: {
    flex: 1,
    minHeight: 64,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.emergencyRed,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    ...SHADOWS.glowOrange,
  },
  charcoalSosLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: COLORS.cream,
    letterSpacing: 0.4,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 253, 249, 0.12)',
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricLabel: {
    fontSize: 10.5,
    color: 'rgba(255, 253, 249, 0.62)',
    marginBottom: 2,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.cream,
  },
  metricDivider: {
    width: 1,
    height: 22,
    backgroundColor: 'rgba(255, 253, 249, 0.14)',
  },

  /* ==========================================
     Current Location Section
     ========================================== */
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...SHADOWS.subtle,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  liveLocTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pulseDotGreenSolid: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.tealPrimary,
    marginRight: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyPrimary,
  },
  refreshLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: COLORS.tealSoft,
    borderRadius: RADIUS.sm,
  },
  refreshLocText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.tealPrimary,
    marginLeft: 4,
  },
  currentLocBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.porcelain,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.sand,
  },
  locIconCircle: {
    marginRight: SPACING.sm,
  },
  locTextColumn: {
    flex: 1,
  },
  locAddressText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.navyPrimary,
  },
  locCoordinatesText: {
    fontSize: 11,
    color: COLORS.tealPrimary,
    fontWeight: '600',
    marginTop: 2,
  },
  locUpdateMeta: {
    fontSize: 10.5,
    color: COLORS.grayTextMuted,
    marginTop: 2,
  },
  simToggleHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.porcelain,
    borderWidth: 1,
    borderColor: COLORS.sand,
  },
  simCardWrapper: {
    backgroundColor: COLORS.porcelain,
    borderRadius: RADIUS.lg,
    padding: SPACING.sm,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.sand,
  },
  trustedDispatchRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  trustedDispatchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.porcelain,
    borderWidth: 1,
    borderColor: COLORS.sand,
  },
  trustedDispatchText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.charcoal,
  },
  simHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  simBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
  },
  simBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.warningOrange,
    marginLeft: 3,
  },
  simHintText: {
    fontSize: 11,
    color: COLORS.grayTextSecondary,
  },
  simButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  simStepBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.tealPrimary,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    gap: 4,
  },
  simStepBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.white,
  },
  simArriveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.tealPrimary,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    gap: 4,
  },
  simArriveBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.tealPrimary,
  },
  batteryNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.tealSoft,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    marginTop: SPACING.sm,
  },
  batteryNoteText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.tealPrimary,
    lineHeight: 15,
  },

  /* Family Alert Card */
  familyAlertCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...SHADOWS.subtle,
  },
  familyAlertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  familyAlertTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.navyPrimary,
  },
  familyAlertDesc: {
    fontSize: 12.5,
    color: COLORS.grayTextSecondary,
    lineHeight: 18,
  },
  boldText: {
    fontWeight: '800',
    color: COLORS.navyPrimary,
  },
  quickActionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: SPACING.md,
  },
  shareRideBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.tealSoft,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.tealMuted,
  },
  shareRideBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.tealPrimary,
  },
  sosAlertBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.emergencyRed,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  sosAlertBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.white,
  },

  /* Emergency Notice */
  emergencyNoticeBox: {
    backgroundColor: COLORS.warningSoft,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.warningBorder,
    ...SHADOWS.subtle,
  },
  emergencyNoticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  emergencyNoticeTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.warningOrange,
    marginLeft: 6,
  },
  emergencyNoticeBody: {
    fontSize: 12.5,
    color: COLORS.navyPrimary,
    lineHeight: 18,
    marginVertical: 4,
  },
  dismissNoticeBtn: {
    alignSelf: 'flex-end',
    marginTop: 6,
  },
  dismissNoticeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.warningOrangeDark,
  },

  /* Actions */
  actionsContainer: {
    marginTop: SPACING.sm,
  },
  actionBtn: {
    marginBottom: SPACING.sm,
  },
  stopCancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  stopCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.grayTextSecondary,
  },
});
