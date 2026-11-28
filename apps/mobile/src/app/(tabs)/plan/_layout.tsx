import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="new" options={{ presentation: "modal" }} />
      <Stack.Screen name="[id]/index" />
      <Stack.Screen name="[id]/add" options={{ presentation: "modal" }} />
      <Stack.Screen name="[id]/item" options={{ presentation: "modal" }} />
      <Stack.Screen name="[id]/run" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
      <Stack.Screen name="[id]/log" options={{ presentation: "modal" }} />
      <Stack.Screen name="[id]/card" />
    </Stack>
  );
}
