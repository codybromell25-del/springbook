import { InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, useFonts } from "@expo-google-fonts/instrument-sans";
import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { Colors } from "@/constants/theme";
import { AuthProvider, useAuth } from "@/lib/auth";
import { QueryProvider } from "@/lib/query";

SplashScreen.preventAutoHideAsync();

function AuthGate({ fontsReady }: { fontsReady: boolean }) {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading || !fontsReady) return;
    const inAuth = segments[0] === "(auth)";
    if (!session && !inAuth) router.replace("/(auth)/sign-in");
    else if (session && inAuth) router.replace("/(tabs)/home");
    SplashScreen.hideAsync();
  }, [session, loading, fontsReady, segments, router]);

  if (!fontsReady) return null;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const [fontsReady] = useFonts({
    "Panchang-Light": require("../../assets/fonts/Panchang-Light.otf"),
    "Panchang-Medium": require("../../assets/fonts/Panchang-Medium.otf"),
    "Panchang-Semibold": require("../../assets/fonts/Panchang-Semibold.otf"),
    "Panchang-Bold": require("../../assets/fonts/Panchang-Bold.otf"),
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
  });
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  const c = Colors[scheme === "dark" ? "dark" : "light"];
  const theme = {
    ...base,
    colors: { ...base.colors, background: c.background, card: c.background, text: c.text, border: c.border, primary: c.accent },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.background }}>
      <ThemeProvider value={theme}>
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
        <QueryProvider>
          <AuthProvider>
            <AuthGate fontsReady={fontsReady} />
          </AuthProvider>
        </QueryProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
