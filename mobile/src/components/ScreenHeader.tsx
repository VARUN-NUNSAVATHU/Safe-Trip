import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '../utils/theme';
import { useAppTheme } from '../hooks/useSafeRouteState';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  dark?: boolean;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onBack,
  rightAction,
  dark = false,
}) => {
  const { colors, isDark } = useAppTheme();
  const useDarkColors = dark || isDark;
  return (
    <View style={[styles.container, dark && { backgroundColor: colors.navyDark }]}>
      <View style={styles.leftRow}>
        {showBack && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onBack}
            style={[styles.backBtn, { backgroundColor: colors.porcelain, borderColor: colors.sand }]}
          >
            <Ionicons
              name="chevron-back"
              size={24}
              color={useDarkColors ? '#FFFDF9' : colors.textPrimary}
            />
          </TouchableOpacity>
        )}
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: useDarkColors ? '#FFFDF9' : colors.textPrimary }]}>{title}</Text>
          {subtitle && (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>

      {rightAction && <View style={styles.rightWrap}>{rightAction}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  darkContainer: {
    backgroundColor: COLORS.navyDark,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backBtn: {
    marginRight: SPACING.sm,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.porcelain,
    borderWidth: 1,
    borderColor: COLORS.sand,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.charcoal,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  lightTitle: {
    color: COLORS.textPrimary,
  },
  darkTitle: {
    color: COLORS.white,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  lightSubtitle: {
    color: COLORS.textSecondary,
  },
  darkSubtitle: {
    color: COLORS.textMuted,
  },
  rightWrap: {
    marginLeft: SPACING.sm,
  },
});
