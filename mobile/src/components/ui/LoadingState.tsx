import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../../utils/theme';
import { useAppTheme } from '../../hooks/useSafeRouteState';

interface LoadingStateProps {
  message?: string;
  compact?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Checking route details...',
  compact = false,
}) => {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.cream, borderColor: colors.sand }, compact && styles.compact]}>
      <ActivityIndicator size={compact ? 'small' : 'large'} color={colors.coral} />
      <Text style={[styles.text, { color: colors.textSecondary }]}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.grayBorder,
    marginBottom: SPACING.md,
    gap: 10,
    ...SHADOWS.subtle,
  },
  compact: {
    padding: SPACING.md,
    flexDirection: 'row',
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
