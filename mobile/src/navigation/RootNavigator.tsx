import React from 'react';
import { NavigationContainer, createNavigationContainerRef, LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../services/authService';
import { SplashScreen } from '../screens/SplashScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { HomeZoneScreen } from '../screens/HomeZoneScreen';
import { DestinationsScreen } from '../screens/DestinationsScreen';
import { StartTripScreen } from '../screens/StartTripScreen';
import { ActiveTripScreen } from '../screens/ActiveTripScreen';
import { TripCompletedScreen } from '../screens/TripCompletedScreen';
import { SafetyCopilotScreen } from '../screens/SafetyCopilotScreen';
import { AnalyticsScreen } from '../screens/AnalyticsScreen';
import { TabNavigator } from './TabNavigator';
import { AuthModal } from '../components/AuthModal';
import { useSafeRoute } from '../hooks/useSafeRouteState';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Client-side Web & Deep-Link Routing Configuration
 * Maps clean URL paths to React Navigation screens and nested tabs.
 */
const ROUTE_DOCUMENT_TITLES: Record<string, string> = {
  Splash: 'Safe-Trip — Travel with confidence',
  Onboarding: 'Welcome — Safe-Trip',
  Login: 'Sign In — Safe-Trip',
  Register: 'Create Account — Safe-Trip',
  MainTabs: 'Dashboard — Safe-Trip',
  HomeTab: 'Dashboard — Safe-Trip',
  DestinationsTab: 'Destinations — Safe-Trip',
  ContactsTab: 'Family Circle — Safe-Trip',
  SettingsTab: 'Settings — Safe-Trip',
  SetHomeLocation: 'Home Safety Zone — Safe-Trip',
  Destinations: 'Destinations — Safe-Trip',
  StartTrip: 'Plan Journey — Safe-Trip',
  ActiveTrip: 'Live Journey — Safe-Trip',
  TripCompleted: 'Arrival Confirmed — Safe-Trip',
  SafetyCopilot: 'Safety Check — Safe-Trip',
  Analytics: 'Journey Insights — Safe-Trip',
};

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [
    'safetrip://',
    'http://localhost:8081',
    'http://localhost:5000',
    'https://safetrip-production.onrender.com',
    'https://safe-trip.onrender.com',
    'https://safetrip.app',
  ],
  config: {
    screens: {
      Splash: '',
      Onboarding: 'onboarding',
      Login: 'login',
      Register: 'register',
      MainTabs: {
        path: 'app',
        screens: {
          HomeTab: 'dashboard',
          DestinationsTab: 'destinations',
          ContactsTab: 'contacts',
          SettingsTab: 'settings',
        },
      },
      SetHomeLocation: 'home-zone',
      Destinations: 'manage-destinations',
      StartTrip: 'start-trip',
      ActiveTrip: 'active-trip',
      TripCompleted: 'trip-completed',
      SafetyCopilot: 'safety-check',
      Analytics: 'insights',
    },
  },
};

const AppNavigator: React.FC = () => {
  const { isAuthModalOpen, authModalTab, closeAuthModal } = useSafeRoute();

  return (
    <>
      <NavigationContainer
        ref={navigationRef}
        linking={linking}
        documentTitle={{
          formatter: (options, route) => {
            const name = route?.name || '';
            if (ROUTE_DOCUMENT_TITLES[name]) {
              return ROUTE_DOCUMENT_TITLES[name];
            }
            return options?.title ? `${options.title} — Safe-Trip` : 'Safe-Trip — Travel with confidence';
          },
        }}
        onStateChange={async () => {
          try {
            const currentRoute = navigationRef.getCurrentRoute();
            if (
              currentRoute?.name &&
              !['Splash', 'Login', 'Register', 'Onboarding'].includes(currentRoute.name)
            ) {
              const user = await authService.getStoredUser();
              if (user && user.email) {
                await AsyncStorage.setItem('@saferoute_last_screen', currentRoute.name);
                await AsyncStorage.setItem('@saferoute_has_visited', 'true');
                await AsyncStorage.removeItem('@saferoute_logged_out');
              }
            }
          } catch {}
        }}
      >
        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{
            headerShown: false,
            animation: 'fade_from_bottom',
          }}
        >
          <Stack.Screen name="Splash" component={SplashScreen} options={{ title: 'Safe-Trip' }} />
          <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ title: 'Welcome' }} />
          <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Sign In' }} />
          <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Create Account' }} />
          <Stack.Screen name="MainTabs" component={TabNavigator} options={{ title: 'Dashboard' }} />
          <Stack.Screen name="SetHomeLocation" component={HomeZoneScreen} options={{ title: 'Home Safety Zone' }} />
          <Stack.Screen name="Destinations" component={DestinationsScreen} options={{ title: 'Destinations' }} />
          <Stack.Screen name="StartTrip" component={StartTripScreen} options={{ title: 'Plan Journey' }} />
          <Stack.Screen name="ActiveTrip" component={ActiveTripScreen} options={{ title: 'Live Journey' }} />
          <Stack.Screen name="TripCompleted" component={TripCompletedScreen} options={{ title: 'Arrival Confirmed' }} />
          <Stack.Screen name="SafetyCopilot" component={SafetyCopilotScreen} options={{ title: 'Safety Check' }} />
          <Stack.Screen name="Analytics" component={AnalyticsScreen} options={{ title: 'Journey Insights' }} />
        </Stack.Navigator>
      </NavigationContainer>
      <AuthModal
        visible={isAuthModalOpen}
        onClose={closeAuthModal}
        initialTab={authModalTab}
      />
    </>
  );
};

export const RootNavigator: React.FC = () => {
  return <AppNavigator />;
};
