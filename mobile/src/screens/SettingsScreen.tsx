import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../utils/theme';
import { useSafeRoute, useAppTheme } from '../hooks/useSafeRouteState';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScreenHeader } from '../components/ScreenHeader';
import { SafeButton } from '../components/SafeButton';
import { WebHeader } from '../components/WebHeader';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { API_BASE_URL } from '../services/apiConfig';
import { authService } from '../services/authService';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { speakSafetyMessage } from '../utils/speechService';

export const SettingsScreen: React.FC = () => {
  const { isDesktopWeb, isWideDesktop } = useResponsiveLayout();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, isDark, toggleDarkMode } = useAppTheme();
  const {
    user,
    setUser,
    homeZone,
    settings,
    updateSettings,
    updateAccessibility,
    isGeofenceMonitoring,
    toggleGeofenceMonitoring,
    triggerGeofenceExitAlert,
    logout,
  } = useSafeRoute();

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleAvatarUploadWeb = async (file: File) => {
    setIsUploadingAvatar(true);
    setUploadError(null);
    try {
      const token = await authService.getStoredToken();
      if (!token) {
        throw new Error('Please sign in to upload a profile photo.');
      }
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await fetch(`${API_BASE_URL}/upload/avatar`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Avatar upload failed.');
      }
      const baseOrigin = API_BASE_URL.replace(/\/api\/?$/, '');
      setUser((prev) => ({ ...prev, avatarUrl: `${baseOrigin}${json.fileUrl}` }));
    } catch (err: any) {
      setUploadError(err?.message || 'Upload failed.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.setItem('@saferoute_logged_out', 'true');
    await AsyncStorage.removeItem('@saferoute_last_screen');
    await logout();
    navigation.replace('Splash');
  };

  const displayName = user.name || (user.email ? user.email.split('@')[0] : 'Guest User');
  const displayEmail = user.email || 'Not signed in';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'ST';

  return (
    <View style={[styles.container, { backgroundColor: colors.porcelain }]}>
      <WebHeader
        activeRoute="SettingsTab"
        title="Account & Safety Settings"
        subtitle="Manage home geofence parameters, alert sounds & privacy preferences"
      />

      <ScrollView
        style={styles.mainScrollView}
        contentContainerStyle={[styles.scrollContent, isDesktopWeb && styles.webScrollContent]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.responsiveShell, isDesktopWeb && styles.webResponsiveShell]}>
          {!isDesktopWeb && (
            <ScreenHeader
              title="Settings"
              subtitle="App preferences & geofence parameters"
            />
          )}
          <View style={isWideDesktop ? styles.webColumnsRow : undefined}>
            <View style={isWideDesktop ? styles.webLeftCol : undefined}>
              {uploadError && (
                <ErrorBanner
                  title="Upload Error"
                  message={uploadError}
                  onDismiss={() => setUploadError(null)}
                />
              )}

              {/* User Profile Card */}
              <View style={[styles.profileCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                <View style={[styles.avatarCircle, { backgroundColor: colors.coral }]}>
                  {user.avatarUrl ? (
                    <Image source={{ uri: user.avatarUrl }} style={{ width: 56, height: 56, borderRadius: 28 }} />
                  ) : (
                    <Text style={styles.avatarText}>{initials}</Text>
                  )}
                </View>
                <View style={styles.profileInfo}>
                  <Text style={[styles.profileName, { color: colors.textPrimary }]}>{displayName}</Text>
                  <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>{displayEmail}</Text>
                  <View
                    style={[
                      styles.badgeProtected,
                      { backgroundColor: colors.forestSoft, borderColor: colors.forestBorder },
                    ]}
                  >
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={12}
                      color={colors.forest}
                    />
                    <Text style={[styles.badgeProtectedText, { color: colors.forest }]}>
                      Protected Safe-Trip Account
                    </Text>
                  </View>
                  {Platform.OS === 'web' && (
                    <TouchableOpacity
                      disabled={isUploadingAvatar}
                      onPress={() => {
                        if (typeof document === 'undefined') return;
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = 'image/png,image/jpeg,image/webp';
                        input.onchange = () => {
                          const file = input.files?.[0];
                          if (file) handleAvatarUploadWeb(file);
                        };
                        input.click();
                      }}
                      style={{ marginTop: 8 }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.tealPrimary }}>
                        {isUploadingAvatar ? 'Uploading photo...' : 'Upload Profile Photo'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Section: Appearance */}
              <View style={[styles.sectionCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                <View style={styles.sectionTitleRow}>
                  <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Appearance</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: isDark ? colors.charcoal : colors.coralSoft,
                        borderColor: isDark ? colors.sand : colors.coralMuted,
                      },
                    ]}
                  >
                    <Text style={[styles.statusBadgeText, { color: isDark ? colors.coralLight : colors.coral }]}>
                      {isDark ? 'NIGHT' : 'SANDSTONE'}
                    </Text>
                  </View>
                </View>

                <View style={styles.settingRowToggle}>
                  <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
                    <Ionicons name={isDark ? 'moon' : 'moon-outline'} size={18} color={colors.coral} />
                  </View>
                  <View style={styles.rowTextCol}>
                    <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Dark Mode</Text>
                    <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                      Obsidian Sandstone theme for comfortable night travel
                    </Text>
                  </View>
                  <Switch
                    accessibilityLabel="Toggle dark mode"
                    value={isDark}
                    onValueChange={toggleDarkMode}
                    trackColor={{ false: colors.grayBorder, true: colors.coral }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>

              {/* Section: Safety Tools & Insights */}
              <View style={[styles.sectionCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Safety Tools & Insights</Text>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('SafetyCopilot')}
                  style={styles.settingRowAction}
                >
                  <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
                    <Ionicons name="shield-checkmark-outline" size={18} color={colors.coral} />
                  </View>
                  <View style={styles.rowTextCol}>
                    <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Route Safety Check</Text>
                    <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Weather conditions, precautions & nearby emergency help</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.coral} />
                </TouchableOpacity>
                <View style={[styles.divider, { backgroundColor: colors.graySubtle }]} />
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('Analytics')}
                  style={styles.settingRowAction}
                >
                  <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
                    <Ionicons name="stats-chart-outline" size={18} color={colors.coralLight} />
                  </View>
                  <View style={styles.rowTextCol}>
                    <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Journey Insights</Text>
                    <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Personal travel summary, distance & safety readiness</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.coral} />
                </TouchableOpacity>
              </View>

              {/* Section: About & Privacy */}
              <View style={[styles.sectionCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
                <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Safety & Privacy</Text>

                <View style={styles.settingRowInfo}>
                  <Ionicons name="lock-closed-outline" size={18} color={colors.textSecondary} style={styles.staticIcon} />
                  <Text style={[styles.staticText, { color: colors.textSecondary }]}>Location data is encrypted and private</Text>
                </View>

                <View style={styles.settingRowInfo}>
                  <Ionicons name="shield-outline" size={18} color={colors.textSecondary} style={styles.staticIcon} />
                  <Text style={[styles.staticText, { color: colors.textSecondary }]}>Safe-Trip v2.0 (Web & Mobile)</Text>
                </View>
              </View>

              {isWideDesktop && (
                <SafeButton
                  title="Sign Out"
                  variant="outline"
                  size="md"
                  onPress={handleLogout}
                  icon={<Ionicons name="log-out-outline" size={18} color={COLORS.navyPrimary} />}
                  style={styles.logoutBtn}
                />
              )}
            </View>

            <View style={isWideDesktop ? styles.webRightCol : undefined}>
              {/* Section: Geofence Detection */}
        <View style={[styles.sectionCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
          <View style={styles.sectionTitleRow}>
            <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Geofence Detection</Text>
            <View
              style={[
                styles.statusBadge,
                isGeofenceMonitoring ? styles.statusBadgeActive : styles.statusBadgePaused,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  isGeofenceMonitoring ? styles.statusDotActive : styles.statusDotPaused,
                ]}
              />
              <Text
                style={[
                  styles.statusBadgeText,
                  isGeofenceMonitoring ? styles.statusBadgeTextActive : styles.statusBadgeTextPaused,
                ]}
              >
                {isGeofenceMonitoring ? 'ACTIVE' : 'PAUSED'}
              </Text>
            </View>
          </View>

          {/* Master Geofence Toggle */}
          <View style={styles.settingRowToggle}>
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={isGeofenceMonitoring ? colors.coral : colors.textMuted}
              />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Home Geofencing Reminder</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                {isGeofenceMonitoring
                  ? `Monitoring ${homeZone.radiusMeters}m safe perimeter`
                  : 'Geofence detection paused'}
              </Text>
            </View>
            <Switch
              value={isGeofenceMonitoring}
              onValueChange={(val) => {
                toggleGeofenceMonitoring(val);
              }}
              trackColor={{ false: colors.grayBorder, true: colors.coral }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.graySubtle }]} />

          {/* Configure Home Location */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('SetHomeLocation')}
            style={styles.settingRowAction}
          >
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons name="home-outline" size={18} color={colors.coral} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Home Zone Location</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                {homeZone.address} ({homeZone.radiusMeters}m radius)
              </Text>
            </View>
            <View style={styles.glassChevron}>
              <Ionicons name="chevron-forward" size={14} color={colors.coral} />
            </View>
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: colors.graySubtle }]} />

          <View style={styles.settingRowToggle}>
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons name="flash-outline" size={18} color={colors.coralLight} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Auto-Prompt on Boundary Exit</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Trigger alarm as soon as you step out of home</Text>
            </View>
            <Switch
              value={settings.autoPromptOnExit}
              onValueChange={(val) => updateSettings({ autoPromptOnExit: val })}
              trackColor={{ false: colors.grayBorder, true: colors.coral }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.graySubtle }]} />

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={triggerGeofenceExitAlert}
            accessibilityRole="button"
            accessibilityLabel="Preview home departure reminder"
            style={styles.settingRowAction}
          >
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons name="notifications-outline" size={18} color={colors.coral} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Preview Departure Reminder</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Sample the alert shown when stepping outside your home perimeter</Text>
            </View>
            <View style={styles.glassChevron}>
              <Ionicons name="chevron-forward" size={14} color={colors.coral} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Section: Alarm & Notification Preferences */}
        <View style={[styles.sectionCard, { backgroundColor: colors.cream, borderColor: colors.sand }]}>
          <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Alarm & Alert Sound</Text>

          <View style={styles.settingRowToggle}>
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons name="volume-high-outline" size={18} color={colors.coral} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Audible Reminder Alarm</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Loud, distinct chime when exiting home zone</Text>
            </View>
            <Switch
              value={settings.alarmSoundEnabled}
              onValueChange={(val) => updateSettings({ alarmSoundEnabled: val })}
              trackColor={{ false: colors.grayBorder, true: colors.coral }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.graySubtle }]} />

          <View style={styles.settingRowToggle}>
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons name="phone-portrait-outline" size={18} color={colors.textPrimary} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Haptic Vibration</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Vibrate phone during geofence prompt</Text>
            </View>
            <Switch
              value={settings.vibrationEnabled}
              onValueChange={(val) => updateSettings({ vibrationEnabled: val })}
              trackColor={{ false: colors.grayBorder, true: colors.coral }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Section: Assistive & Inclusive Travel */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.cream, borderColor: colors.sand },
            settings.accessibility.highContrastMode && { borderWidth: 2, borderColor: colors.textPrimary },
          ]}
        >
          <View style={styles.sectionTitleRow}>
            <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>Assistive & Inclusive Travel</Text>
            <View style={[styles.statusBadge, styles.statusBadgeActive]}>
              <Ionicons name="accessibility-outline" size={11} color={colors.coral} style={{ marginRight: 4 }} />
              <Text style={[styles.statusBadgeText, { color: colors.coral }]}>INCLUSIVE</Text>
            </View>
          </View>

          <View style={styles.settingRowToggle}>
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons name="contrast-outline" size={18} color={colors.textPrimary} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>High-Contrast & Large Buttons</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Stronger borders and 56px+ touch targets for easier tapping</Text>
            </View>
            <Switch
              accessibilityLabel="Toggle high-contrast mode and large buttons"
              value={settings.accessibility.highContrastMode || settings.accessibility.largeTouchTargets}
              onValueChange={(val) =>
                updateAccessibility({ highContrastMode: val, largeTouchTargets: val })
              }
              trackColor={{ false: colors.grayBorder, true: colors.coral }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.graySubtle }]} />

          <View style={styles.settingRowToggle}>
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons name="mic-outline" size={18} color={colors.coral} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Spoken Voice Guidance</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Read departure alerts, SOS status & route briefings aloud</Text>
            </View>
            <Switch
              accessibilityLabel="Toggle spoken voice guidance"
              value={settings.accessibility.voiceGuidanceEnabled}
              onValueChange={(val) => {
                updateAccessibility({ voiceGuidanceEnabled: val });
                if (val) {
                  speakSafetyMessage('Spoken voice guidance is now active on Safe-Trip.', true);
                }
              }}
              trackColor={{ false: colors.grayBorder, true: colors.coral }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.graySubtle }]} />

          <View style={styles.settingRowToggle}>
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons name="sunny-outline" size={18} color={colors.amber} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Visual Flash Alerts</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>High-visibility screen border pulse for deaf & hard-of-hearing alerts</Text>
            </View>
            <Switch
              accessibilityLabel="Toggle visual flash alerts"
              value={settings.accessibility.visualFlashAlerts}
              onValueChange={(val) => updateAccessibility({ visualFlashAlerts: val })}
              trackColor={{ false: colors.grayBorder, true: colors.coral }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.graySubtle }]} />

          <View style={styles.settingRowToggle}>
            <View style={[styles.rowIconCircle, { backgroundColor: colors.graySubtle }]}>
              <Ionicons name="walk-outline" size={18} color={colors.coralLight} />
            </View>
            <View style={styles.rowTextCol}>
              <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>Step-Free / Wheelchair Priority</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Prioritize ramp & elevator advisories and share support needs on live tracker</Text>
            </View>
            <Switch
              accessibilityLabel="Toggle step-free and wheelchair priority"
              value={settings.accessibility.wheelchairFriendlyMode}
              onValueChange={(val) => updateAccessibility({ wheelchairFriendlyMode: val })}
              trackColor={{ false: colors.grayBorder, true: colors.coral }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Logout CTA (Mobile & Narrow Screens) */}
        {!isWideDesktop && (
          <SafeButton
            title="Sign Out"
            variant="outline"
            size="md"
            onPress={handleLogout}
            icon={<Ionicons name="log-out-outline" size={18} color={COLORS.navyPrimary} />}
            style={styles.logoutBtn}
          />
        )}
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
    backgroundColor: COLORS.grayLight,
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
    maxWidth: 1180,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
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
    flex: 0.9,
    minWidth: 0,
  },
  webRightCol: {
    flex: 1.25,
    minWidth: 0,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    ...SHADOWS.subtle,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.brandGreenSoft,
    borderWidth: 1.5,
    borderColor: COLORS.brandGreenMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.brandGreenDark,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.navyPrimary,
  },
  profileEmail: {
    fontSize: 12.5,
    color: COLORS.grayTextSecondary,
    marginTop: 1,
  },
  badgeProtected: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.tealSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    marginTop: 4,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: COLORS.tealMuted,
  },
  badgeProtectedText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.tealPrimary,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    ...SHADOWS.subtle,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navyPrimary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  statusBadgeActive: {
    backgroundColor: COLORS.tealSoft,
    borderColor: COLORS.tealMuted,
  },
  statusBadgePaused: {
    backgroundColor: COLORS.graySubtle,
    borderColor: COLORS.grayBorder,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  statusDotActive: {
    backgroundColor: COLORS.tealPrimary,
  },
  statusDotPaused: {
    backgroundColor: COLORS.grayTextMuted,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statusBadgeTextActive: {
    color: COLORS.tealPrimary,
  },
  statusBadgeTextPaused: {
    color: COLORS.grayTextSecondary,
  },
  settingRowAction: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  settingRowToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  rowIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.graySubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  rowTextCol: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  rowTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.navyPrimary,
  },
  rowSubtitle: {
    fontSize: 11.5,
    color: COLORS.grayTextSecondary,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.graySubtle,
    marginVertical: 8,
  },
  settingRowInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  staticIcon: {
    marginRight: SPACING.sm,
  },
  staticText: {
    fontSize: 12.5,
    color: COLORS.grayTextSecondary,
  },
  logoutBtn: {
    marginTop: SPACING.xs,
    marginBottom: SPACING.xl,
  },
  glassChevron: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.coralSoft,
    borderWidth: 1,
    borderColor: COLORS.coralMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
