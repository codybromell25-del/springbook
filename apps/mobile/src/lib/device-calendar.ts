/**
 * Write-back of the schedule to the phone's calendar (expo-calendar, legacy API).
 * A "Spring Notes" calendar is created once; each session gets one event whose
 * id is stored in class_logs.calendar_event_id. No-ops on web.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Calendar from "expo-calendar/legacy";
import { Platform } from "react-native";

import type { ClassLog, Studio } from "./data";
import { supabase } from "./supabase";

const CAL_TITLE = "Spring Notes";
const KEY = (uid: string) => `springnotes.calendarSync.${uid}`;
const enabled = new Map<string, boolean>();
let currentUid: string | null = null;

export const calendarSupported = Platform.OS !== "web";

export async function isCalendarSyncEnabled(uid: string) {
  currentUid = uid;
  if (enabled.has(uid)) return enabled.get(uid)!;
  try {
    const v = (await AsyncStorage.getItem(KEY(uid))) === "1";
    enabled.set(uid, v);
    return v;
  } catch {
    return false;
  }
}

export async function setCalendarSyncEnabled(uid: string, on: boolean) {
  currentUid = uid;
  enabled.set(uid, on);
  try {
    await AsyncStorage.setItem(KEY(uid), on ? "1" : "0");
  } catch {
    // storage unavailable; in-memory flag still applies for this run
  }
}

export async function requestCalendarAccess() {
  if (!calendarSupported) return false;
  const res = await Calendar.requestCalendarPermissionsAsync();
  return res.granted;
}

/** Find or create the "Spring Notes" calendar. */
async function ensureCalendar(): Promise<string> {
  const all = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const mine = all.find((c) => c.title === CAL_TITLE && c.allowsModifications);
  if (mine) return mine.id;
  if (Platform.OS === "ios") {
    const def = await Calendar.getDefaultCalendarAsync();
    return Calendar.createCalendarAsync({ title: CAL_TITLE, color: "#1C1A17", entityType: Calendar.EntityTypes.EVENT, sourceId: def.source.id, name: CAL_TITLE, ownerAccount: "personal" });
  }
  // Android: a local calendar owned by the app
  return Calendar.createCalendarAsync({
    title: CAL_TITLE,
    color: "#1C1A17",
    entityType: Calendar.EntityTypes.EVENT,
    source: { isLocalAccount: true, name: CAL_TITLE, type: Calendar.SourceType.LOCAL },
    name: CAL_TITLE,
    ownerAccount: "personal",
    accessLevel: Calendar.CalendarAccessLevel.OWNER,
  });
}

export function eventTitle(s: Pick<ClassLog, "title" | "status">, studioName: string | undefined) {
  const base = [s.title || "Pilates class", studioName].filter(Boolean).join(" · ");
  return s.status === "cancelled" ? `Cancelled: ${base}` : s.status === "covered" ? `Covered: ${base}` : base;
}

function eventDetails(s: ClassLog, studioName: string | undefined) {
  const start = new Date(s.scheduled_at ?? s.taught_at);
  const end = new Date(start.getTime() + s.length_min * 60_000);
  return { title: eventTitle(s, studioName), startDate: start, endDate: end, notes: `Status: ${s.status}${s.cancelled_reason ? ` (${s.cancelled_reason})` : ""}\nSpring Notes`, timeZone: "Europe/Dublin" };
}

/**
 * Upsert events for the given sessions. Returns how many were created.
 * Stores new event ids on the rows (one update per new event).
 */
export async function syncSessionsToDevice(sessions: ClassLog[], studios: Studio[]) {
  if (!calendarSupported) return 0;
  const ok = await requestCalendarAccess();
  if (!ok) throw new Error("Calendar access was not allowed.");
  const calId = await ensureCalendar();
  const name = (id: string) => studios.find((s) => s.id === id)?.name;
  let created = 0;
  for (const s of sessions) {
    const details = eventDetails(s, name(s.studio_id));
    if (s.calendar_event_id) {
      try {
        await Calendar.updateEventAsync(s.calendar_event_id, details);
        continue;
      } catch {
        // event was deleted on the device — recreate below
      }
    }
    const eventId = await Calendar.createEventAsync(calId, details);
    await supabase.from("class_logs").update({ calendar_event_id: eventId }).eq("id", s.id);
    created += 1;
  }
  return created;
}

/**
 * Called after any session mutation: if sync is on and the session has an
 * event, update its title/time ("Cancelled: " prefix etc). Fire-and-forget.
 */
export function onSessionChanged(row: ClassLog) {
  if (!calendarSupported || !row.calendar_event_id || !currentUid || !enabled.get(currentUid)) return;
  Calendar.getEventAsync(row.calendar_event_id)
    .then((ev) => {
      const studio = ev.title.includes(" · ") ? ev.title.split(" · ").pop() : undefined;
      return Calendar.updateEventAsync(row.calendar_event_id!, eventDetails(row, studio));
    })
    .catch(() => undefined);
}

/** Remove all Spring Notes events (when the toggle is switched off). */
export async function removeDeviceCalendar() {
  if (!calendarSupported) return;
  const all = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const mine = all.find((c) => c.title === CAL_TITLE && c.allowsModifications);
  if (mine) await Calendar.deleteCalendarAsync(mine.id).catch(() => undefined);
}

export type DeviceEvent = { id: string; calendarId: string; title: string; start: Date; end: Date; recurring: boolean };

/** Read all events from every calendar for the next `days` days (import). */
export async function readDeviceEvents(days = 28): Promise<DeviceEvent[]> {
  if (!calendarSupported) return [];
  const ok = await requestCalendarAccess();
  if (!ok) throw new Error("Calendar access was not allowed.");
  const cals = (await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)).filter((c) => c.title !== CAL_TITLE);
  if (!cals.length) return [];
  const from = new Date();
  const to = new Date(from.getTime() + days * 86_400_000);
  const events = await Calendar.getEventsAsync(cals.map((c) => c.id), from, to);
  return events
    .filter((e) => !e.allDay)
    .map((e) => ({ id: e.id, calendarId: e.calendarId, title: e.title || "Untitled", start: new Date(e.startDate), end: new Date(e.endDate), recurring: !!e.recurrenceRule }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}
