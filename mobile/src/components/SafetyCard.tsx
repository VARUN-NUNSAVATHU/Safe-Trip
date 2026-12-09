import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../utils/theme';
import { ActiveTripState, HomeZone } from '../types';
import { useSafeRouteOptional } from '../hooks/useSafeRouteState';

interface SafetyCardProps {
  homeZone: HomeZone;
  activeTrip: ActiveTripState | null;
  onPressHomeZone?: () => void;
  onPressActiveTrip?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Sandstone Luxury Editorial Home Zone & Active Journey Status Card
 * Matches the Charcoal (#30394A) radar card aesthetic with Forest Active pill & Coral warmth.
 */
export const SafetyCard: React.FC<SafetyCardProps> = ({
  homeZone,
  activeTrip,
  onPressHomeZone,
  onPressActiveTrip,
  containerStyle,
}) => {
  const safeRoute = useSafeRouteOptional();
  const highContrast = Boolean(safeRoute?.settings?.accessibility?.highContrastMode);
  const isTripActive = !!activeTrip;

  return (
    <View style={[styles.cardContainer, containerStyle]}>
      {isTripActive ? (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onPressActiveTrip}
          accessibilityRole="button"
          accessibilityLabel={`Active trip heading to ${activeTrip.destination.name}, approximately ${activeTrip.estimatedArrivalMinutes} minutes remaining`}
          accessibilityHint="Opens live GPS journey tracking and family safety controls"
          style={[
            styles.charcoalShell,
            highContrast && { borderWidth: 2.5, borderColor: '#FFFDF9' },
          ]}
        >
          <LinearGradient
            colors={[COLORS.charcoal, '#232A38']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.charcoalInner}
          >
            {/* Ambient Coral Concentric Radar Glow */}
            <View style={styles.radarHaloOuter} pointerEvents="none">
              <View style={styles.radarHaloInner}>
                <View style={styles.radarPinCircle}>
                  <Ionicons name="navigate" size={14} color={COLORS.white} />
                </View>
              </View>
            </View>

            <View style={styles.topRow}>
              <View style={styles.activeBadgeForest}>
                <View style={styles.dotForest} />
                <Text style={styles.activeBadgeText}>Live Tracking</Text>
              </View>
              <Text style={styles.etaBadgeText}>
                ~{activeTrip.estimatedArrivalMinutes} min ETA
              </Text>
            </View>

            <Text style={styles.charcoalTitle} numberOfLines={1}>
              {activeTrip.startLocation?.name || 'Home'} → {activeTrip.destination.name}
            </Text>
            <Text style={styles.charcoalSub} numberOfLines={1}>
              {activeTrip.notifiedContacts.length} family contacts in the loop • {activeTrip.distanceRemainingKm.toFixed(1)} km left
            </Text>

            <View style={styles.progressTrackDark}>
              <View
                style={[
                  styles.progressFillCoral,
                  { width: `${Math.min(Math.max(activeTrip.journeyProgressPercent || 12, 8), 100)}%` },
                ]}
              />
            </View>

            <View style={styles.cardFooterDark}>
              <Text style={styles.footerTextDark}>Open live map, family share & SOS</Text>
              <View style={styles.arrowCircleCoral}>
                <Ionicons name="arrow-forward" size={12} color={COLORS.white} />
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={onPressHomeZone}
          accessibilityRole="button"
          accessibilityLabel={`${homeZone.name || 'Home Zone'} protected, perimeter ${homeZone.radiusMeters} meters`}
          accessibilityHint="Opens Home Zone perimeter settings"
          style={[
            styles.charcoalShell,
            highContrast && { borderWidth: 2.5, borderColor: '#FFFDF9' },
          ]}
        >
          <LinearGradient
            colors={[COLORS.charcoal, '#232A38']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.charcoalInner}
          >
            {/* Ambient Coral Concentric Radar Glow on right */}
            <View style={styles.radarHaloOuter} pointerEvents="none">
              <View style={styles.radarHaloInner}>
                <View style={styles.radarPinCircle}>
                  <Ionicons name="location" size={14} color={COLORS.white} />
                </View>
              </View>
            </View>

            <View style={styles.topRow}>
              <View style={styles.homeLabelRow}>
                <View style={styles.homeIconPill}>
                  <Ionicons name="home-outline" size={13} color={COLORS.coralLight} />
                </View>
                <Text style={styles.homeLabelText}>{homeZone.name || 'Home Zone'}</Text>
              </View>

              <View style={styles.activeBadgeForest}>
                <View style={styles.dotForest} />
                <Text style={styles.activeBadgeText}>Active</Text>
              </View>
            </View>

            <Text style={styles.heroMetric}>{homeZone.radiusMeters || 200} m</Text>
            <Text style={styles.charcoalSub} numberOfLines={1}>
              Your safety perimeter is monitoring.
            </Text>

            <View style={styles.cardFooterDark}>
              <Text style={styles.footerMutedMeta} numberOfLines={1}>
                {homeZone.address || `${homeZone.latitude.toFixed(4)}°, ${homeZone.longitude.toFixed(4)}°`}
              </Text>
              <Text style={styles.editZoneCta}>Edit →</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  charcoalShell: {
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    ...SHADOWS.glowCharcoal,
  },
  charcoalInner: {
    padding: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  radarHaloOuter: {
    position: 'absolute',
    right: -24,
    bottom: -26,
    width: 156,
    height: 156,
    borderRadius: 78,
    backgroundColor: 'rgba(201, 130, 103, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(201, 130, 103, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarHaloInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(201, 130, 103, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(201, 130, 103, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarPinCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.coral,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 253, 249, 0.85)',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  homeLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  homeIconPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeLabelText: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    fontWeight: '600',
    color: 'rgba(255, 253, 249, 0.92)',
  },
  activeBadgeForest: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(71, 116, 93, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(134, 193, 162, 0.38)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    gap: 6,
  },
  dotForest: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#7AC49B',
  },
  activeBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#D5EFE0',
  },
  etaBadgeText: {
    fontFamily: FONTS.mono,
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.coralLight,
  },
  heroMetric: {
    fontFamily: FONTS.heading,
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.cream,
    letterSpacing: -0.8,
    marginBottom: 4,
  },
  charcoalTitle: {
    fontFamily: FONTS.heading,
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.cream,
    letterSpacing: -0.3,
    marginBottom: 4,
    paddingRight: 72,
  },
  charcoalSub: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: 'rgba(255, 253, 249, 0.72)',
    paddingRight: 72,
  },
  progressTrackDark: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 253, 249, 0.14)',
    marginTop: 14,
    overflow: 'hidden',
  },
  progressFillCoral: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: COLORS.coral,
  },
  cardFooterDark: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 253, 249, 0.1)',
    gap: 10,
  },
  footerTextDark: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 253, 249, 0.85)',
  },
  footerMutedMeta: {
    flex: 1,
    fontSize: 11.5,
    color: 'rgba(255, 253, 249, 0.62)',
    paddingRight: 64,
  },
  editZoneCta: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.coralLight,
    zIndex: 2,
  },
  arrowCircleCoral: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
