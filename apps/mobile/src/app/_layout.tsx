import { DMSerifDisplay_400Regular, DMSerifDisplay_400Regular_Italic } from "@expo-google-fonts/dm-serif-display";
import { InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, useFonts } from "@expo-google-fonts/instrument-sans";
import { DefaultTheme, ThemeProvider } from "@react-navigation/native";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { Colors } from "@/constants/theme";
import { AuthProvider, useAuth } from "@/lib/auth";
import { useNeedsOnboarding } from "@/lib/onboarding";
import { QueryProvider } from "@/lib/query";

SplashScreen.preventAutoHideAsync();

function AuthGate({ fontsReady }: { fontsReady: boolean }) {
  const { session, loading } = useAuth();
  const needsOnboarding = useNeedsOnboarding();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading || !fontsReady) return;
    const inAuth = segments[0] === "(auth)";
    const inOnboarding = segments[0] === "onboarding";
    if (!session && !inAuth) router.replace("/(auth)/sign-in");
    else if (session && needsOnboarding === true && !inOnboarding) router.replace("/onboarding");
    else if (session && inAuth && needsOnboarding === false) router.replace("/(tabs)/home");
    SplashScreen.hideAsync();
  }, [session, loading, fontsReady, segments, router, needsOnboarding]);

  if (!fontsReady) return null;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsReady] = useFonts({
    DMSerifDisplay_400Regular,
    DMSerifDisplay_400Regular_Italic,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
  });
  // Paper & ink only, regardless of the system setting.
  const base = DefaultTheme;
  const c = Colors.light;
  const theme = {
    ...base,
    colors: { ...base.colors, background: c.background, card: c.background, text: c.text, border: c.border, primary: c.accent },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.surface }}>
      <View style={[{ flex: 1, backgroundColor: c.background }, Platform.OS === "web" && { width: "100%", maxWidth: 520, alignSelf: "center" }]}>
      <ThemeProvider value={theme}>
        <StatusBar style="dark" />
        <QueryProvider>
          <AuthProvider>
            <AuthGate fontsReady={fontsReady} />
          </AuthProvider>
        </QueryProvider>
      </ThemeProvider>
      </View>
    </GestureHandlerRootView>
  );
}
