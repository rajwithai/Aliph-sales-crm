import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { StageBadge } from "./StageBadge";
import type { Lead } from "@workspace/api-client-react";

interface LeadCardProps {
  lead: Lead;
}

export function LeadCard({ lead }: LeadCardProps) {
  const colors = useColors();

  const overdueColor =
    lead.nextFollowupDate &&
    new Date(lead.nextFollowupDate) < new Date()
      ? colors.destructive
      : colors.mutedForeground;

  const s = StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 8,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: 8,
    },
    nameBlock: {
      flex: 1,
      gap: 2,
    },
    name: {
      fontSize: 15,
      fontWeight: "600" as const,
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
    },
    org: {
      fontSize: 13,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    chevron: {
      paddingTop: 2,
    },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    followup: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    followupText: {
      fontSize: 11,
      color: overdueColor,
      fontFamily: "Inter_400Regular",
    },
    owner: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
    },
    tempRow: {
      flexDirection: "row",
      gap: 2,
    },
    tempDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
  });

  const tempDots = Array.from({ length: 5 }, (_, i) => ({
    active: i < (lead.temperature ?? 0),
  }));

  const formatDate = (d: string | null | undefined) => {
    if (!d) return null;
    const date = new Date(d);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <TouchableOpacity
      style={s.card}
      activeOpacity={0.75}
      onPress={() => router.push(`/lead/${lead.id}`)}
      testID={`lead-card-${lead.id}`}
    >
      <View style={s.header}>
        <View style={s.nameBlock}>
          <Text style={s.name} numberOfLines={1}>{lead.fullName}</Text>
          <Text style={s.org} numberOfLines={1}>{lead.organization}</Text>
        </View>
        <View style={s.chevron}>
          <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
        </View>
      </View>

      <View style={s.footer}>
        <StageBadge stage={lead.stage} priority={lead.priority} small />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={s.tempRow}>
            {tempDots.map((dot, i) => (
              <View
                key={i}
                style={[
                  s.tempDot,
                  {
                    backgroundColor: dot.active
                      ? colors.primary
                      : colors.border,
                  },
                ]}
              />
            ))}
          </View>
          {lead.nextFollowupDate ? (
            <View style={s.followup}>
              <Feather name="clock" size={11} color={overdueColor} />
              <Text style={s.followupText}>{formatDate(lead.nextFollowupDate)}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}
