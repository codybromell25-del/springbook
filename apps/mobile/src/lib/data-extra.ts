/**
 * Extra data hooks that sit beside data.ts (kept separate so the two can be
 * edited independently). Same rules: screens import hooks, never supabase.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "./auth";
import { createStarterClass } from "./starter-class";
import { supabase } from "./supabase";

/** Archive (never delete) a studio — logs and invoices keep pointing at it. */
export function useArchiveStudio() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await supabase.from("studios").update({ archived: true }).eq("id", id).select().single();
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["studios"] }),
  });
}

/** Build the 55-minute intermediate reformer starter class for a new user. */
export function useCreateStarterClass() {
  const qc = useQueryClient();
  const { session } = useAuth();
  return useMutation({
    mutationFn: async ({ studioId }: { studioId: string | null }) => createStarterClass(session!.user.id, studioId),
    onSuccess: (cls) => {
      qc.invalidateQueries({ queryKey: ["classes"] });
      qc.invalidateQueries({ queryKey: ["class_items", cls.id] });
    },
  });
}
