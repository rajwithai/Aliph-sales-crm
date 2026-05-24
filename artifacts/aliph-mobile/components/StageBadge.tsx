import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";

const STAGE_SHORT: Record<string, string> = {
  "New Contact": "New",
  "First Conversation Done": "Convo",
  Qualified: "Qualified",
  "Need Discovery Meeting": "Discovery",
  "Solution Fit Identified": "Fit",
  "Meeting Confirmed": "Meeting",
  "Proposal/Demo Needed": "Proposal",
  "Proposal Sent": "Sent",
  "Follow-up Required": "Follow-up",
  "Negotiation/Decision": "Negotiating",
  Converted: "Converted",
  "Long-Term Nurture": "Nurture",
  "Not Relevant/Closed": "Closed",
};

const STAGE_COLORS: Record<string, string> = {
  "New Contact": "#60a5fa",
  "First Conversation Done": "#818cf8",
  Qualified: "#34d399",
  "Need Discovery Meeting": "#fbbf24",
  "Solution Fit Identified": "#f59e0b",
  "Meeting Confirmed": "#f59e0b",
  "Proposal/Demo Needed": "#f97316",
  "Proposal Sent": "#ef4444",
  "Follow-up Required": "#f87171",
  "Negotiation/Decision": "#e879f9",
  Converted: "#10b981",
  "Long-Term Nurture": "#6b7280",
  "Not Relevant/Closed": "#4b5563",
};

interface StageBadgeProps {
  stage: string;
  priority?: string;
  small?: boolean;
}

export function StageBadge({ stage, priority, small }: StageBadgeProps) {
  const colors = useColors();
  const stageColor = STAGE_COLORS[stage] ?? "#60a5fa";

  const priorityColor =
    priority === "hot"
      ? colors.hot
      : priority === "warm"
      ? colors.warm
      : priority === "normal"
      ? colors.normal
      : colors.mutedForeground;

  const s = StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexWrap: "wrap",
    },
    stagePill: {
      backgroundColor: `${stageColor}20`,
      borderRadius: 4,
      paddingHorizontal: small ? 6 : 8,
      paddingVertical: small ? 2 : 3,
      borderWidth: 1,
      borderColor: `${stageColor}40`,
    },
    stageText: {
      fontSize: small ? 10 : 11,
      fontFamily: "Inter_600SemiBold",
      color: stageColor,
      letterSpacing: 0.2,
    },
    priorityDot: {
      width: small ? 6 : 8,
      height: small ? 6 : 8,
      borderRadius: 4,
      backgroundColor: priorityColor,
    },
  });

  return (
    <View style={s.row}>
      <View style={s.stagePill}>
        <Text style={s.stageText}>{STAGE_SHORT[stage] ?? stage}</Text>
      </View>
      {priority ? <View style={s.priorityDot} /> : null}
    </View>
  );
}
