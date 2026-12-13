import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { DefaultTheme, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { obtenerToken } from '@/storage/appStorage';

// Mostrar las notificaciones incluso cuando la aplicación está abierta.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const segmentoPrincipal = segments[0];

  const [authChecked, setAuthChecked] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    Fredoka: require('@/assets/fonts/Fredoka-Regular.ttf'),
    FredokaMedium: require('@/assets/fonts/Fredoka-Medium.ttf'),
    FredokaSemiBold: require('@/assets/fonts/Fredoka-SemiBold.ttf'),
    FredokaBold: require('@/assets/fonts/Fredoka-Bold.ttf'),
  });

  useEffect(() => {
    if (!fontsLoaded && !fontError) {
      return;
    }

    let activo = true;

    const comprobarSesion = async () => {
      try {
        const token = await obtenerToken();

        if (!activo) {
          return;
        }

        const estaEnAutenticacion =
          segmentoPrincipal === 'login' ||
          segmentoPrincipal === 'registro';

        if (token && estaEnAutenticacion) {
          router.replace('/(tabs)');
        } else if (!token && !estaEnAutenticacion && segmentoPrincipal) {
          router.replace('/login');
        }
      } catch (error) {
        console.error('Error al comprobar la sesión:', error);

        if (activo && segmentoPrincipal !== 'login' && segmentoPrincipal !== 'registro') {
          router.replace('/login');
        }
      } finally {
        if (activo) {
          setAuthChecked(true);
        }
      }
    };

    comprobarSesion();

    return () => {
      activo = false;
    };
  }, [fontsLoaded, fontError, segmentoPrincipal, router]);

  if ((!fontsLoaded && !fontError) || !authChecked) {
    return null;
  }

  return (
    <ThemeProvider value={DefaultTheme}>
      <StatusBar style="light" />

      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'none',
          contentStyle: {
            backgroundColor: '#F5F6FA',
          },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="perfil" />
        <Stack.Screen name="login" />
        <Stack.Screen name="registro" />
        <Stack.Screen name="explore" />
      </Stack>

      <AnimatedSplashOverlay />
    </ThemeProvider>
  );
}
