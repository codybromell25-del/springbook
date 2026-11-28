import { z } from "zod";

export const Apparatus = z.enum(["mat", "reformer"]);
export type Apparatus = z.infer<typeof Apparatus>;

export const Level = z.enum(["beginner", "intermediate", "advanced"]);
export type Level = z.infer<typeof Level>;

export const ClassLength = z.union([z.literal(45), z.literal(55)]);
export type ClassLength = z.infer<typeof ClassLength>;

export const BlockKind = z.enum(["warm_up", "centre", "standing", "finish", "custom"]);
export type BlockKind = z.infer<typeof BlockKind>;

export const BLOCK_LABEL: Record<BlockKind, string> = {
  warm_up: "Warm-up",
  centre: "Centre work",
  standing: "Standing",
  finish: "Finish",
  custom: "Block",
};

export const RedeemCodeInput = z.object({
  code: z
    .string()
    .trim()
    .min(4)
    .max(32)
    .transform((s) => s.toUpperCase().replace(/\s+/g, "")),
});
