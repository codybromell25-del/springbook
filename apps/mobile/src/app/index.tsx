import { Redirect } from "expo-router";

import { useAuth } from "@/lib/auth";
import { useNeedsOnboarding } from "@/lib/onboarding";

/** Root gate: signed out → sign in; brand-new → onboarding; otherwise Home. */
export default function Index() {
  const { session, loading } = useAuth();
  const needsOnboarding = useNeedsOnboarding();
  if (loading) return null;
  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (needsOnboarding === undefined) return null;
  return <Redirect href={needsOnboarding ? "/onboarding" : "/(tabs)/home"} />;
}
