import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Activity } from "@workspace/api-client-react";

const TYPE_ICON: Record<string, { icon: string; color: string }> = {
  stage_change: { icon: "git-commit", color: "#818cf8" },
  owner_change: { icon: "user", color: "#60a5fa" },
  priority_change: { icon: "flag", color: "#f97316" },
  meeting_added: { icon: "calendar", color: "#34d399" },
  comment_added: { icon: "message-circle", color: "#a78bfa" },
  commitment_added: { icon: "check-circle", color: "#10b981" },
  quick_outcome: { icon: "zap", color: "#f59e0b" },
  reminder_set: { icon: "bell", color: "#fb923c" },
  created: { icon: "plus-circle", color: "#d3910d" },
};

interface ActivityItemProps {
  activity: Activity;
  isLast?: boolean;
}

export function ActivityItem({ activity, isLast }: ActivityItemProps) {
  const colors = useColors();
  const typeConfig = TYPE_ICON[activity.type] ?? { icon: "activity", color: colors.mutedForeground };

  const formatTime = (d: string) => {
    const date = new Date(d);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffH = Math.floor(diffMs / 3600000);
    const diffD = Math.floor(diffMs / 86400000);
    if (diffH < 1) return "Just now";
    if (diffH < 24) return `${diffH}h ago`;
    if (diffD < 7) return `${diffD}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const s = StyleSheet.create({
    row: {
      flexDirection: "row",
      gap: 12,
    },
    timeline: {
      alignItems: "center",
      width: 28,
    },
    iconContainer: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: `${typeConfig.color}20`,
      alignItems: "center",
      justifyContent: "center",
    },
    line: {
      width: 1,
      flex: 1,
      backgroundColor: colors.border,
      marginTop: 4,
    },
    content: {
      flex: 1,
      paddingBottom: isLast ? 0 : 16,
      gap: 2,
    },
    description: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      lineHeight: 18,
    },
    meta: {
      fontSize: 11,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
  });

  return (
    <View style={s.row}>
      <View style={s.timeline}>
        <View style={s.iconContainer}>
          <Feather name={typeConfig.icon as any} size={13} color={typeConfig.color} />
        </View>
        {!isLast && <View style={s.line} />}
      </View>
      <View style={s.content}>
        <Text style={s.description}>{activity.description}</Text>
        <Text style={s.meta}>{activity.createdByName} · {formatTime(activity.createdAt)}</Text>
      </View>
    </View>
  );
}
