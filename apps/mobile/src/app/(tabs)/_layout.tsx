import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { StyleSheet, View, type ColorValue } from "react-native";

import { ToastHost } from "@/components/toast";
import { useColors } from "@/components/ui";
import { Fonts } from "@/constants/theme";
import { useEnsureSessions } from "@/lib/schedule";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

function icon(name: IoniconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size - 2} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const c = useColors();
  // Planned sessions for the next six weeks are generated once per app open.
  useEnsureSessions();
  return (
    <View style={{ flex: 1 }}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: { backgroundColor: c.background, borderTopColor: c.border, borderTopWidth: StyleSheet.hairlineWidth },
        tabBarLabelStyle: { fontFamily: Fonts.sansMedium, fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase" },
      }}
    >
      <Tabs.Screen name="home" options={{ title: "Home", tabBarIcon: icon("home-outline") }} />
      <Tabs.Screen name="schedule" options={{ title: "Week", tabBarIcon: icon("calendar-outline") }} />
      <Tabs.Screen name="plan" options={{ title: "Plan", tabBarIcon: icon("list-outline") }} />
      <Tabs.Screen name="library" options={{ title: "Library", tabBarIcon: icon("book-outline") }} />
      <Tabs.Screen name="money" options={{ title: "Money", tabBarIcon: icon("receipt-outline") }} />
      <Tabs.Screen name="settings" options={{ title: "You", tabBarIcon: icon("person-outline") }} />
    </Tabs>
    <ToastHost />
    </View>
  );
}
