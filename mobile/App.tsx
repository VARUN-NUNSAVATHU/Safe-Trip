import React, { useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { SafeRouteProvider, useAppTheme } from './src/hooks/useSafeRouteState';
import { RootNavigator, navigationRef } from './src/navigation/RootNavigator';
import { ACTION_START_TRIP } from './src/services/notificationService';

const ThemedAppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isDark, colors } = useAppTheme();

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.body.style.backgroundColor = colors.porcelain;
      document.body.style.color = colors.textPrimary;
      const styleEl = document.getElementById('safetrip-web-global-styles');
      if (styleEl) {
        styleEl.textContent = styleEl.textContent
          ?.replace(/background-color:\s*#[0-9a-fA-F]+;/, `background-color: ${colors.porcelain};`)
          .replace(/color:\s*#[0-9a-fA-F]+;/, `color: ${colors.textPrimary};`) || styleEl.textContent;
      }
    }
  }, [isDark, colors.porcelain, colors.textPrimary]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={[styles.appContainer, { backgroundColor: colors.porcelain }]}>
        {children}
      </View>
    </>
  );
};

export default function App() {
  useEffect(() => {
    // Web Global Scroll, Google Fonts & Sandstone Styling setup
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined') {
      const fontId = 'safetrip-google-fonts';
      if (!document.getElementById(fontId)) {
        const link = document.createElement('link');
        link.id = fontId;
        link.rel = 'stylesheet';
        link.href =
          'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap';
        document.head.appendChild(link);
      }

      const styleId = 'safetrip-web-global-styles';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
          html, body {
            margin: 0;
            padding: 0;
            height: 100%;
            width: 100%;
            overflow-x: hidden;
            background-color: #F4E8DC;
            color: #1E232C;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            -webkit-font-smoothing: antialiased;
          }
          #root {
            display: flex;
            height: 100%;
            width: 100%;
          }
          button:focus-visible, [role="button"]:focus-visible, input:focus-visible, a:focus-visible {
            outline: 2px solid #DE6E48 !important;
            outline-offset: 2px;
          }
          /* Sandstone Warm Scrollbar */
          ::-webkit-scrollbar {
            width: 8px;
            height: 8px;
          }
          ::-webkit-scrollbar-track {
            background: #F4E8DC;
          }
          ::-webkit-scrollbar-thumb {
            background: #D4BFB0;
            border-radius: 4px;
          }
          ::-webkit-scrollbar-thumb:hover {
            background: #DE6E48;
          }
        `;
        document.head.appendChild(style);
      }

      // Handle iframe wheel scroll events to scroll the active page view
      const handleGlobalWheelScroll = (e: MessageEvent) => {
        try {
          const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
          if (data && data.type === 'SAFE_PAGE_SCROLL' && typeof data.deltaY === 'number') {
            const scrollContainers = Array.from(document.querySelectorAll('div')).filter((el) => {
              const s = window.getComputedStyle(el);
              return (
                (s.overflowY === 'auto' || s.overflowY === 'scroll') &&
                el.scrollHeight > el.clientHeight
              );
            });
            const target =
              scrollContainers[0] ||
              document.querySelector('[data-scroll-container="true"]') ||
              document.scrollingElement ||
              document.documentElement ||
              document.body;
            if (target && typeof (target as any).scrollBy === 'function') {
              (target as any).scrollBy({ top: data.deltaY, behavior: 'auto' });
            } else {
              window.scrollBy({ top: data.deltaY, behavior: 'auto' });
            }
          }
        } catch {}
      };

      window.addEventListener('message', handleGlobalWheelScroll);
      return () => {
        window.removeEventListener('message', handleGlobalWheelScroll);
      };
    }
  }, []);

  useEffect(() => {
    // Listen for notification interactions (e.g. tapping "START TRIP" from notification)
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const actionIdentifier = response.actionIdentifier;

      if (
        actionIdentifier === ACTION_START_TRIP ||
        actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER
      ) {
        console.log('[App] "START TRIP" action received from notification. Navigating to StartTrip...');
        if (navigationRef.isReady()) {
          navigationRef.navigate('StartTrip', {});
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <SafeRouteProvider>
        <ThemedAppShell>
          <RootNavigator />
        </ThemedAppShell>
      </SafeRouteProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    backgroundColor: '#F4E8DC',
    width: '100%',
    height: '100%',
  },
});
