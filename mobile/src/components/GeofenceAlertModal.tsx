import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../utils/theme';
import { SafeButton } from './SafeButton';
import { useSafeRouteOptional, useAppTheme } from '../hooks/useSafeRouteState';
import { speakSafetyMessage, stopSpeaking, triggerAssistiveHaptic } from '../utils/speechService';

interface GeofenceAlertModalProps {
  visible: boolean;
  onConfirmTrip: () => void;
  onDismiss: () => void;
  onCustomDestination?: () => void;
}

export const GeofenceAlertModal: React.FC<GeofenceAlertModalProps> = ({
  visible,
  onConfirmTrip,
  onDismiss,
  onCustomDestination,
}) => {
  const safeRoute = useSafeRouteOptional();
  const { colors } = useAppTheme();
  const accessPrefs = safeRoute?.settings?.accessibility;
  const voiceEnabled = Boolean(accessPrefs?.voiceGuidanceEnabled);
  const visualFlash = accessPrefs?.visualFlashAlerts ?? true;
  const vibrationEnabled = safeRoute?.settings?.vibrationEnabled ?? true;
  const [flashPhase, setFlashPhase] = useState(false);

  const spokenAlertCopy =
    'SafeTrip departure alert. You stepped outside your home zone. Tap Start Trip to notify your family contacts automatically.';

  useEffect(() => {
    if (!visible) {
      stopSpeaking();
      setFlashPhase(false);
      return;
    }

    if (voiceEnabled) {
      speakSafetyMessage(spokenAlertCopy, true);
    }
    triggerAssistiveHaptic('warning', vibrationEnabled);

    if (!visualFlash) return;
    const interval = setInterval(() => {
      setFlashPhase((prev) => !prev);
    }, 550);

    return () => {
      clearInterval(interval);
      stopSpeaking();
    };
  }, [visible, voiceEnabled, visualFlash, vibrationEnabled]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View
        style={[
          styles.overlay,
          visualFlash && flashPhase && { backgroundColor: 'rgba(234, 88, 12, 0.34)' },
        ]}
      >
        <View
          style={[
            styles.alertCard,
            { backgroundColor: colors.cream, borderColor: colors.sand },
            visualFlash &&
              flashPhase && {
                borderColor: '#EA580C',
                borderWidth: 3,
              },
            accessPrefs?.highContrastMode && { borderColor: colors.textPrimary, borderWidth: 2.5 },
          ]}
        >
          {/* Top Alarm Warning Indicator */}
          <View style={styles.alarmBadgeContainer}>
            <View style={styles.pulseRing}>
              <View style={styles.alarmIconCircle}>
                <Ionicons name="notifications" size={28} color={COLORS.warningOrange} />
              </View>
            </View>
          </View>

          <Text style={[styles.warningTag, { color: colors.coral }]}>GEOFENCE EXIT DETECTED</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>You Left Your Home Zone!</Text>

          <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
            Safe-Trip noticed you stepped outside your home perimeter. Did you start travelling?
          </Text>

          {/* Family Reminder Box */}
          <View style={[styles.reminderBox, { backgroundColor: colors.porcelain, borderColor: colors.sand }]}>
            <Ionicons name="people" size={20} color={colors.coral} style={styles.reminderIcon} />
            <Text style={[styles.reminderText, { color: colors.textSecondary }]}>
              Start a trip to automatically notify <Text style={[styles.boldText, { color: colors.textPrimary }]}>your family circle</Text> so they know you are on your way safely.
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonGroup}>
            <SafeButton
              title="START TRIP"
              variant="teal"
              size="lg"
              onPress={onConfirmTrip}
              icon={<Ionicons name="paper-plane" size={20} color={COLORS.white} />}
              style={styles.actionBtn}
            />

            {onCustomDestination && (
              <SafeButton
                title="Choose Specific Destination"
                variant="blue"
                size="md"
                onPress={onCustomDestination}
                icon={<Ionicons name="map-outline" size={18} color={COLORS.white} />}
                style={styles.actionBtn}
              />
            )}

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => speakSafetyMessage(spokenAlertCopy, true)}
              accessibilityRole="button"
              accessibilityLabel="Read departure alert aloud"
              style={styles.speakHelperBtn}
            >
              <Ionicons name="volume-high-outline" size={16} color={COLORS.brandGreenDark} />
              <Text style={styles.speakHelperText}>Read Alert Aloud</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onDismiss}
              accessibilityRole="button"
              accessibilityLabel="I am still nearby, dismiss alert"
              style={[styles.dismissBtn, { minHeight: 48, justifyContent: 'center' }]}
            >
              <Text style={styles.dismissText}>I'm Still Nearby (Dismiss)</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 24, 40, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  alertCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    ...SHADOWS.float,
    borderWidth: 1.5,
    borderColor: COLORS.warningBorder,
  },
  alarmBadgeContainer: {
    marginBottom: SPACING.md,
    marginTop: -SPACING.xs,
  },
  pulseRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.warningBorder,
  },
  alarmIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.subtle,
  },
  warningTag: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.warningOrange,
    letterSpacing: 1,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
    letterSpacing: -0.3,
  },
  bodyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  reminderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.brandGreenSoft,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderGreen,
    marginBottom: SPACING.lg,
    width: '100%',
  },
  reminderIcon: {
    marginRight: SPACING.sm,
  },
  reminderText: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  boldText: {
    fontWeight: '700',
    color: COLORS.brandGreenDark,
  },
  buttonGroup: {
    width: '100%',
  },
  actionBtn: {
    width: '100%',
    marginBottom: SPACING.sm,
  },
  speakHelperBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: SPACING.xs,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.brandGreenSoft,
    borderWidth: 1,
    borderColor: COLORS.borderGreen,
    minHeight: 44,
  },
  speakHelperText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brandGreenDark,
  },
  dismissBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
});
