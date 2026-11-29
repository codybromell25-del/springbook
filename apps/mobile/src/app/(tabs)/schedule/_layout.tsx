import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="slot" options={{ presentation: "modal" }} />
      <Stack.Screen name="session" options={{ presentation: "modal" }} />
      <Stack.Screen name="import" options={{ presentation: "modal" }} />
    </Stack>
  );
}
