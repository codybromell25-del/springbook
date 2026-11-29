/**
 * First-run onboarding gate. We show onboarding once, when the profile has no
 * name OR the user has no studios — and never again once the local flag is set
 * (so skipping is respected and nobody gets trapped).
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

import { useAuth } from "./auth";
import { useProfile, useStudios } from "./data";

const KEY = (uid: string) => `springnotes.onboarded.${uid}`;

// In-memory mirror so the gate reacts the moment onboarding finishes.
const known = new Map<string, boolean>();
const listeners = new Set<() => void>();
function notify() {
  for (const l of listeners) l();
}

export async function markOnboarded(uid: string) {
  known.set(uid, true);
  notify();
  try {
    await AsyncStorage.setItem(KEY(uid), "1");
  } catch {
    // storage unavailable (private tab etc.) — the profile name still gates it
  }
}

export function useOnboardedFlag(): boolean | undefined {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [flag, setFlag] = useState<boolean | undefined>(uid ? known.get(uid) : false);
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    const sync = () => alive && setFlag(known.get(uid));
    listeners.add(sync);
    if (!known.has(uid)) {
      AsyncStorage.getItem(KEY(uid))
        .then((v) => {
          if (!known.has(uid)) known.set(uid, v === "1");
          notify();
        })
        .catch(() => {
          if (!known.has(uid)) known.set(uid, false);
          notify();
        });
    } else {
      sync();
    }
    return () => {
      alive = false;
      listeners.delete(sync);
    };
  }, [uid]);
  return uid ? flag : false;
}

/**
 * undefined while deciding, then true/false. Errors (offline, etc.) resolve to
 * false so the app never blocks on the gate.
 */
export function useNeedsOnboarding(): boolean | undefined {
  const { session } = useAuth();
  const flag = useOnboardedFlag();
  const profile = useProfile();
  const studios = useStudios();
  if (!session) return false;
  if (flag === undefined) return undefined;
  if (flag) return false;
  if (profile.isError || studios.isError) return false;
  if (!profile.data || !studios.data) return undefined;
  return !profile.data.full_name || studios.data.length === 0;
}
