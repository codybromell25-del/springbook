import { springSettingLabel } from "@springnotes/shared";
import * as Print from "expo-print";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { Button, Row, Screen, Spacer, Text, useColors } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { useClass, useClassItems, useStudios, type ClassItem, type ClassPlan } from "@/lib/data";

const BLOCK_LABEL: Record<ClassItem["block"], string> = { warm_up: "Warm-up", centre: "Centre work", standing: "Standing", finish: "Finish", custom: "" };

function esc(s: string | null | undefined) {
  return (s ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
}

/** One-page A4 class card as HTML — printed on device, works offline. */
export function classCardHtml(cls: ClassPlan, items: ClassItem[], studioName?: string) {
  let lastBlock: string | null = null;
  const rows = items
    .map((i, idx) => {
      const block = BLOCK_LABEL[i.block];
      const header = block && block !== lastBlock ? `<tr class="block"><td colspan="4">${esc(block)}</td></tr>` : "";
      lastBlock = block || lastBlock;
      const setup = [i.bar && `Bar ${i.bar}`, i.headrest && `HR ${i.headrest}`, i.straps && `Straps ${i.straps}`].filter(Boolean).join(" · ");
      return `${header}<tr>
        <td class="n">${idx + 1}</td>
        <td><strong>${esc(i.name)}</strong>${i.cues.filter(Boolean).length ? `<div class="cues">${esc(i.cues.filter(Boolean).slice(0, 2).join(" · "))}</div>` : ""}${i.note ? `<div class="note">${esc(i.note)}</div>` : ""}</td>
        <td class="s">${i.springs ? esc(springSettingLabel(i.springs)) : ""}${setup ? `<div class="setup">${esc(setup)}</div>` : ""}</td>
        <td class="t">${Math.round(i.duration_sec / 60)}′</td>
      </tr>`;
    })
    .join("");
  const total = Math.round(items.reduce((s, i) => s + i.duration_sec, 0) / 60);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 14mm; }
    body { font: 11pt -apple-system, Helvetica, Arial, sans-serif; color: #111; }
    h1 { font-size: 20pt; margin: 0; letter-spacing: -0.3pt; }
    .meta { color: #666; margin: 2pt 0 12pt; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 5pt 4pt; border-bottom: 0.5pt solid #ddd; vertical-align: top; }
    td.n { width: 18pt; color: #999; }
    td.s { width: 120pt; color: #333; }
    td.t { width: 28pt; text-align: right; color: #666; }
    tr.block td { border: 0; padding-top: 10pt; font-size: 8.5pt; letter-spacing: 1pt; text-transform: uppercase; color: #888; }
    .cues, .setup { font-size: 9pt; color: #666; margin-top: 1pt; }
    .note { font-size: 9pt; color: #111; font-style: italic; margin-top: 1pt; }
    .foot { margin-top: 10pt; color: #888; font-size: 9pt; display: flex; justify-content: space-between; }
  </style></head><body>
    <h1>${esc(cls.title)}</h1>
    <div class="meta">${cls.apparatus === "mat" ? "Mat" : "Reformer"} · ${cls.length_min} min · ${esc(cls.level)}${studioName ? ` · ${esc(studioName)}` : ""}</div>
    <table>${rows}</table>
    <div class="foot"><span>${items.length} exercises · ${total} min</span><span>Spring Notes</span></div>
  </body></html>`;
}

export default function ClassCard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const c = useColors();
  const cls = useClass(id);
  const items = useClassItems(id);
  const studios = useStudios();
  const [busy, setBusy] = useState<"share" | "print" | null>(null);
  const studioName = studios.data?.find((s) => s.id === cls.data?.studio_id)?.name;

  async function share() {
    if (!cls.data) return;
    setBusy("share");
    try {
      const { uri } = await Print.printToFileAsync({ html: classCardHtml(cls.data, items.data ?? [], studioName) });
      await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: cls.data.title });
    } finally {
      setBusy(null);
    }
  }

  async function print() {
    if (!cls.data) return;
    setBusy("print");
    try {
      await Print.printAsync({ html: classCardHtml(cls.data, items.data ?? [], studioName) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", paddingVertical: Spacing.sm }}>
        <Button title="‹ Back" kind="ghost" onPress={() => router.back()} style={{ minHeight: 44 }} />
      </Row>
      <Text variant="title">Class card</Text>
      <Text tone="textSecondary">One page. Print it or leave it at the front desk — no phone on the reformer.</Text>
      <Spacer />
      <ScrollView style={[styles.preview, { borderColor: c.border }]} contentContainerStyle={{ padding: Spacing.md }}>
        {(items.data ?? []).map((i, idx) => (
          <Row key={i.id} style={{ paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border, alignItems: "flex-start" }}>
            <Text variant="small" tone="textMuted" style={{ width: 20 }}>{idx + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{i.name}</Text>
              {i.cues[0] ? <Text variant="small" tone="textSecondary">{i.cues.filter(Boolean).slice(0, 2).join(" · ")}</Text> : null}
            </View>
            <Text variant="small" tone="textSecondary" style={{ width: 110 }}>{i.springs ? springSettingLabel(i.springs) : ""}</Text>
            <Text variant="small" tone="textMuted">{Math.round(i.duration_sec / 60)}′</Text>
          </Row>
        ))}
      </ScrollView>
      <Spacer />
      <Row>
        <Button title="Share PDF" style={{ flex: 1 }} onPress={share} loading={busy === "share"} />
        <Button title="Print" kind="secondary" style={{ flex: 1 }} onPress={print} loading={busy === "print"} />
      </Row>
      <Spacer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { flex: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: 12 },
});
