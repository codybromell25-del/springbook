import { useRouter } from "expo-router";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

import { Button, Card, EmptyState, Row, Screen, Spacer, Text, useColors, Eyebrow } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { useClasses, useStudios, type ClassPlan } from "@/lib/data";

function levelLabel(l: ClassPlan["level"]) {
  return l.charAt(0).toUpperCase() + l.slice(1);
}

export default function PlanHome() {
  const router = useRouter();
  const c = useColors();
  const classes = useClasses();
  const studios = useStudios();
  const studioName = (id: string | null) => studios.data?.find((s) => s.id === id)?.name;

  return (
    <Screen>
      <Row style={{ justifyContent: "space-between", alignItems: "flex-end", paddingTop: Spacing.sm, paddingBottom: Spacing.md }}>
        <View>
          <Eyebrow>Plan</Eyebrow>
          <Text variant="title">Classes</Text>
        </View>
        <Button title="New class" onPress={() => router.push("/(tabs)/plan/new")} style={{ minHeight: 40 }} />
      </Row>

      {classes.data?.length === 0 ? (
        <EmptyState
          title="No classes yet"
          body="Build your first class in a couple of minutes. Pick mat or reformer, then drag in exercises from your library."
          action={<Button title="Build a class" onPress={() => router.push("/(tabs)/plan/new")} />}
        />
      ) : (
        <FlatList
          data={classes.data ?? []}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ gap: Spacing.sm, paddingBottom: Spacing.xxl }}
          refreshing={classes.isRefetching}
          onRefresh={() => classes.refetch()}
          renderItem={({ item }) => (
            <Pressable onPress={() => router.push({ pathname: "/(tabs)/plan/[id]", params: { id: item.id } })}>
              {({ pressed }) => (
                <Card style={{ opacity: pressed ? 0.7 : 1 }}>
                  <Text variant="heading">{item.title}</Text>
                  <Spacer size="xs" />
                  <Row>
                    <Text variant="small" tone="textSecondary">
                      {item.apparatus === "mat" ? "Mat" : "Reformer"} · {item.length_min} min · {levelLabel(item.level)}
                    </Text>
                    {studioName(item.studio_id) ? (
                      <Text variant="small" tone="textMuted">
                        · {studioName(item.studio_id)}
                      </Text>
                    ) : null}
                  </Row>
                </Card>
              )}
            </Pressable>
          )}
        />
      )}
      <View style={[styles.hairline, { backgroundColor: c.border }]} />
    </Screen>
  );
}

const styles = StyleSheet.create({ hairline: { height: 0 } });
