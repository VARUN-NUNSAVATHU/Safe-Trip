import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS } from '../utils/theme';
import { useAppTheme } from '../hooks/useSafeRouteState';

export interface CountryDialOption {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  minDigits: number;
  maxDigits: number;
  placeholder: string;
}

export const COUNTRY_DIAL_OPTIONS: CountryDialOption[] = [
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', minDigits: 10, maxDigits: 10, placeholder: '9876543210' },
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', minDigits: 10, maxDigits: 10, placeholder: '5550192834' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', minDigits: 10, maxDigits: 11, placeholder: '7700900123' },
  { code: 'AE', name: 'UAE', dialCode: '+971', flag: '🇦🇪', minDigits: 9, maxDigits: 9, placeholder: '501234567' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', minDigits: 8, maxDigits: 8, placeholder: '81234567' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', minDigits: 9, maxDigits: 9, placeholder: '412345678' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', minDigits: 10, maxDigits: 10, placeholder: '4165550199' },
  { code: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', minDigits: 10, maxDigits: 11, placeholder: '15123456789' },
  { code: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', minDigits: 10, maxDigits: 10, placeholder: '9012345678' },
];

interface PhoneCountryInputProps {
  selectedCountry: CountryDialOption;
  onSelectCountry: (country: CountryDialOption) => void;
  phoneDigits: string;
  onChangePhoneDigits: (digitsOnly: string) => void;
  onSubmitEditing?: () => void;
  accessibilityLabel?: string;
}

/**
 * Reusable International Mobile Number Field with Country Selector & Strict Digits-Only Guard.
 * Automatically strips alphabets and non-numeric characters on input.
 */
export const PhoneCountryInput: React.FC<PhoneCountryInputProps> = ({
  selectedCountry,
  onSelectCountry,
  phoneDigits,
  onChangePhoneDigits,
  onSubmitEditing,
  accessibilityLabel = 'Mobile phone number',
}) => {
  const { colors, isDark } = useAppTheme();
  const [pickerOpen, setPickerOpen] = useState(false);

  const handleDigitInput = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, selectedCountry.maxDigits);
    onChangePhoneDigits(digitsOnly);
  };

  // Block alphabetic keys directly on web keyboards while allowing navigation/paste shortcuts
  const webKeyDownProps: any =
    Platform.OS === 'web'
      ? {
          inputMode: 'numeric',
          pattern: '[0-9]*',
          onKeyDown: (e: any) => {
            const allowedKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter', 'Home', 'End'];
            if (allowedKeys.includes(e.key) || e.ctrlKey || e.metaKey) return;
            if (!/^[0-9]$/.test(e.key)) {
              e.preventDefault();
            }
          },
        }
      : {};

  return (
    <View>
      <View style={styles.row}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setPickerOpen((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={`Select country dial code, currently ${selectedCountry.name} ${selectedCountry.dialCode}`}
          style={[
            styles.countryBtn,
            {
              backgroundColor: colors.graySubtle,
              borderColor: pickerOpen ? colors.coral : colors.grayBorder,
            },
          ]}
        >
          <Text style={styles.flag}>{selectedCountry.flag}</Text>
          <Text style={[styles.dialCode, { color: colors.textPrimary }]}>{selectedCountry.dialCode}</Text>
          <Ionicons
            name={pickerOpen ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={colors.textSecondary}
          />
        </TouchableOpacity>

        <View
          style={[
            styles.inputShell,
            {
              backgroundColor: colors.graySubtle,
              borderColor: colors.grayBorder,
            },
          ]}
        >
          <TextInput
            style={[styles.input, { color: colors.textPrimary }]}
            placeholder={selectedCountry.placeholder}
            placeholderTextColor={colors.textMuted}
            keyboardType="number-pad"
            maxLength={selectedCountry.maxDigits}
            value={phoneDigits}
            onChangeText={handleDigitInput}
            onSubmitEditing={onSubmitEditing}
            accessibilityLabel={accessibilityLabel}
            {...webKeyDownProps}
          />
          {phoneDigits.length > 0 && (
            <Text style={[styles.counterText, { color: colors.textMuted }]}>
              {phoneDigits.length}/{selectedCountry.maxDigits}
            </Text>
          )}
        </View>
      </View>

      {pickerOpen && (
        <View
          style={[
            styles.dropdown,
            {
              backgroundColor: isDark ? colors.charcoal : colors.cream,
              borderColor: colors.grayBorder,
            },
          ]}
        >
          <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
            {COUNTRY_DIAL_OPTIONS.map((item) => {
              const isSelected = item.code === selectedCountry.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  activeOpacity={0.75}
                  onPress={() => {
                    onSelectCountry(item);
                    onChangePhoneDigits(phoneDigits.slice(0, item.maxDigits));
                    setPickerOpen(false);
                  }}
                  style={[
                    styles.dropdownItem,
                    { borderBottomColor: colors.grayBorder },
                    isSelected && { backgroundColor: colors.coralSoft },
                  ]}
                >
                  <Text style={styles.flag}>{item.flag}</Text>
                  <Text style={[styles.countryName, { color: colors.textPrimary }]}>{item.name}</Text>
                  <Text
                    style={[
                      styles.countryCode,
                      { color: isSelected ? colors.coral : colors.textSecondary },
                    ]}
                  >
                    {item.dialCode}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countryBtn: {
    height: 48,
    paddingHorizontal: 11,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  flag: {
    fontSize: 16,
  },
  dialCode: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  inputShell: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  counterText: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 6,
  },
  dropdown: {
    marginTop: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    maxHeight: 190,
    overflow: 'hidden',
  },
  dropdownScroll: {
    maxHeight: 190,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  countryName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  countryCode: {
    fontSize: 13,
    fontWeight: '700',
  },
});
