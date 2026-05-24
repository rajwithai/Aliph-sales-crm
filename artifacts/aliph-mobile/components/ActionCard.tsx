import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { RecommendedAction } from "@workspace/api-client-react";

const PRIORITY_CONFIG = {
  hot: { label: "URGENT", color: "#ef4444" },
  warm: { label: "SOON", color: "#f97316" },
  normal: { label: "TODAY", color: "#60a5fa" },
  low: { label: "WHEN FREE", color: "#6b7280" },
};

interface ActionCardProps {
  action: RecommendedAction;
  index: number;
}

export function ActionCard({ action, index }: ActionCardProps) {
  const colors = useColors();
  const pConfig =
    PRIORITY_CONFIG[action.priority as keyof typeof PRIORITY_CONFIG] ??
    PRIORITY_CONFIG.normal;

  const s = StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      borderLeftWidth: 3,
      borderLeftColor: pConfig.color,
      padding: 14,
      gap: 6,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    rank: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    rankText: {
      fontSize: 11,
      fontFamily: "Inter_700Bold",
      color: colors.mutedForeground,
    },
    priorityBadge: {
      backgroundColor: `${pConfig.color}20`,
      borderRadius: 4,
      paddingHorizontal: 6,
      paddingVertical: 2,
    },
    priorityText: {
      fontSize: 10,
      fontFamily: "Inter_700Bold",
      color: pConfig.color,
      letterSpacing: 0.5,
    },
    nameRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flex: 1,
    },
    name: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      flex: 1,
    },
    org: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    reason: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      lineHeight: 18,
    },
    nextAction: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 6,
      backgroundColor: colors.muted,
      borderRadius: 4,
      padding: 8,
      marginTop: 2,
    },
    nextActionText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
      flex: 1,
      lineHeight: 18,
    },
  });

  return (
    <TouchableOpacity
      style={s.card}
      activeOpacity={0.75}
      testID={`action-card-${action.leadId}`}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/lead/${action.leadId}`);
      }}
    >
      <View style={s.header}>
        <View style={s.nameRow}>
          <View style={s.rank}>
            <Text style={s.rankText}>{index + 1}</Text>
          </View>
          <Text style={s.name} numberOfLines={1}>{action.leadName}</Text>
        </View>
        <View style={s.priorityBadge}>
          <Text style={s.priorityText}>{pConfig.label}</Text>
        </View>
      </View>

      <Text style={s.org}>{action.organization} · {action.ownerName}</Text>
      <Text style={s.reason} numberOfLines={2}>{action.reason}</Text>

      {action.nextAction ? (
        <View style={s.nextAction}>
          <Feather name="arrow-right-circle" size={14} color={colors.primary} style={{ marginTop: 2 }} />
          <Text style={s.nextActionText}>{action.nextAction}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}
