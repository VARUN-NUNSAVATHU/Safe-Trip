import React from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { IMAGES } from '../utils/imageAssets';
import { COLORS, FONTS, SHADOWS } from '../utils/theme';

interface BrandMarkProps {
  variant?: 'icon' | 'lockup';
  size?: number;
  lightText?: boolean;
  subtitle?: string;
  style?: ViewStyle;
}

/**
 * Unified Sandstone Brand Mark & Wordmark Lockup for Safe-Trip.
 * Displays the Sandstone Coral Shield-Compass emblem across web headers, onboarding, and auth cards.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = 'icon',
  size = 38,
  lightText = false,
  subtitle = 'Travel with confidence',
  style,
}) => {
  const cornerRadius = Math.round(size * 0.26);

  if (variant === 'icon') {
    return (
      <View
        style={[
          styles.iconFrame,
          { width: size, height: size, borderRadius: cornerRadius },
          style,
        ]}
      >
        <Image
          source={IMAGES.logoSafeTripTransparent}
          style={{ width: size, height: size, borderRadius: cornerRadius }}
          resizeMode="cover"
        />
      </View>
    );
  }

  return (
    <View style={[styles.lockupRow, style]}>
      <View
        style={[
          styles.iconFrame,
          { width: size, height: size, borderRadius: cornerRadius },
        ]}
      >
        <Image
          source={IMAGES.logoSafeTripTransparent}
          style={{ width: size, height: size, borderRadius: cornerRadius }}
          resizeMode="cover"
        />
      </View>
      <View>
        <Text
          style={[
            styles.wordmark,
            lightText && { color: COLORS.cream },
          ]}
        >
          Safe-Trip
        </Text>
        {subtitle ? (
          <Text
            style={[
              styles.tagline,
              lightText && { color: 'rgba(255, 253, 249, 0.78)' },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  lockupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconFrame: {
    overflow: 'hidden',
    backgroundColor: COLORS.coral,
    ...SHADOWS.subtle,
  },
  wordmark: {
    fontFamily: FONTS.heading,
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.charcoal,
    letterSpacing: -0.4,
    lineHeight: 22,
  },
  tagline: {
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    lineHeight: 14,
  },
});
