import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";

import { useColors } from "@/components/ui";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

function icon(name: IoniconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const c = useColors();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.text,
        tabBarInactiveTintColor: c.textMuted,
        tabBarStyle: { backgroundColor: c.background, borderTopColor: c.border },
      }}
    >
      <Tabs.Screen name="plan" options={{ title: "Plan", tabBarIcon: icon("list-outline") }} />
      <Tabs.Screen name="library" options={{ title: "Library", tabBarIcon: icon("library-outline") }} />
      <Tabs.Screen name="money" options={{ title: "Money", tabBarIcon: icon("wallet-outline") }} />
      <Tabs.Screen name="settings" options={{ title: "You", tabBarIcon: icon("person-circle-outline") }} />
    </Tabs>
  );
}
