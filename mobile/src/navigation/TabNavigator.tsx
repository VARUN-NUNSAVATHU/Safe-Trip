import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { TabParamList } from '../types';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { useSafeRoute, useAppTheme } from '../hooks/useSafeRouteState';
import { HomeScreen } from '../screens/HomeScreen';
import { DestinationsScreen } from '../screens/DestinationsScreen';
import { ContactsScreen } from '../screens/ContactsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator<TabParamList>();

/**
 * Sandstone Floating Bottom Navigation Bar
 * Features Cream surface, Sand border, Charcoal inactive icons, Coral active highlight,
 * and centered raised Coral navigation orb to launch/resume journeys.
 */
const SandstoneTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width >= 768;
  const { activeTrip, user, openAuthModal } = useSafeRoute();
  const { colors } = useAppTheme();

  if (isDesktopWeb) {
    return null;
  }

  const handleCenterPress = () => {
    if (activeTrip && activeTrip.status === 'ACTIVE') {
      (navigation as any).navigate('ActiveTrip');
      return;
    }
    if (!user.email) {
      openAuthModal('login');
      return;
    }
    (navigation as any).navigate('StartTrip', {});
  };

  const renderTabItem = (routeIndex: number, label: string, activeIcon: keyof typeof Ionicons.glyphMap, idleIcon: keyof typeof Ionicons.glyphMap) => {
    const route = state.routes[routeIndex];
    const isFocused = state.index === routeIndex;

    const onPress = () => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name as never);
      }
    };

    return (
      <TouchableOpacity
        key={route.key}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={label}
        activeOpacity={0.75}
        onPress={onPress}
        style={styles.tabItem}
      >
        <Ionicons
          name={isFocused ? activeIcon : idleIcon}
          size={21}
          color={isFocused ? colors.coral : colors.textSecondary}
        />
        <Text
          style={[
            styles.tabLabel,
            isFocused ? [styles.tabLabelActive, { color: colors.coral }] : [styles.tabLabelIdle, { color: colors.textSecondary }],
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.tabBarContainer, { backgroundColor: colors.cream, borderTopColor: colors.sand }]}>
      {renderTabItem(0, 'Home', 'home', 'home-outline')}
      {renderTabItem(1, 'Places', 'map', 'map-outline')}

      {/* Center Raised Coral Journey Orb */}
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={handleCenterPress}
        accessibilityRole="button"
        accessibilityLabel={activeTrip ? 'View active trip' : 'Start a new trip'}
        style={styles.centerFabWrap}
      >
        <LinearGradient
          colors={[colors.coralLight, colors.coral, colors.coralDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.centerFab, { borderColor: colors.cream }]}
        >
          <Ionicons
            name={activeTrip ? 'navigate' : 'paper-plane'}
            size={22}
            color="#FFFDF9"
          />
        </LinearGradient>
      </TouchableOpacity>

      {renderTabItem(2, 'Family', 'people', 'people-outline')}
      {renderTabItem(3, 'Settings', 'person', 'person-outline')}
    </View>
  );
};

export const TabNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <SandstoneTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: 'Home', tabBarLabel: 'Home' }} />
      <Tab.Screen name="DestinationsTab" component={DestinationsScreen} options={{ title: 'Destinations', tabBarLabel: 'Places' }} />
      <Tab.Screen name="ContactsTab" component={ContactsScreen} options={{ title: 'Family Circle', tabBarLabel: 'Family' }} />
      <Tab.Screen name="SettingsTab" component={SettingsScreen} options={{ title: 'Settings', tabBarLabel: 'Settings' }} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.cream,
    borderTopWidth: 1,
    borderTopColor: COLORS.sand,
    height: 74,
    paddingBottom: 8,
    paddingTop: 6,
    paddingHorizontal: 8,
    ...SHADOWS.card,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  tabLabelActive: {
    color: COLORS.coral,
    fontWeight: '700',
  },
  tabLabelIdle: {
    color: COLORS.textSecondary,
  },
  centerFabWrap: {
    marginTop: -28,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerFab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: COLORS.cream,
    ...SHADOWS.glowCoral,
  },
});
