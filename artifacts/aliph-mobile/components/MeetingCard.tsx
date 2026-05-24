import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { MeetingNote } from "@workspace/api-client-react";

const STATUS_COLORS: Record<string, string> = {
  scheduled: "#60a5fa",
  confirmed: "#34d399",
  completed: "#10b981",
  cancelled: "#6b7280",
};

interface MeetingCardProps {
  meeting: MeetingNote;
}

export function MeetingCard({ meeting }: MeetingCardProps) {
  const colors = useColors();
  const [expanded, setExpanded] = useState(false);
  const statusColor = STATUS_COLORS[meeting.status] ?? "#60a5fa";

  const formatDate = (d: string) => {
    const date = new Date(d);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const s = StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 12,
      gap: 8,
    },
    leftBlock: {
      flex: 1,
      gap: 3,
    },
    dateRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    date: {
      fontSize: 14,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    type: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    statusBadge: {
      backgroundColor: `${statusColor}20`,
      borderRadius: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
    },
    statusText: {
      fontSize: 11,
      fontFamily: "Inter_600SemiBold",
      color: statusColor,
      textTransform: "capitalize",
    },
    body: {
      paddingHorizontal: 12,
      paddingBottom: 12,
      gap: 8,
    },
    section: {
      gap: 2,
    },
    sectionLabel: {
      fontSize: 10,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    sectionText: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      lineHeight: 19,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
    },
    createdBy: {
      fontSize: 11,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
  });

  return (
    <View style={s.card}>
      <TouchableOpacity
        style={s.header}
        activeOpacity={0.75}
        onPress={() => setExpanded((v) => !v)}
      >
        <View style={s.leftBlock}>
          <View style={s.dateRow}>
            <Feather name="calendar" size={13} color={colors.mutedForeground} />
            <Text style={s.date}>{formatDate(meeting.meetingDate)}</Text>
          </View>
          <Text style={s.type}>{meeting.meetingType}</Text>
        </View>
        <View style={s.statusBadge}>
          <Text style={s.statusText}>{meeting.status}</Text>
        </View>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          color={colors.mutedForeground}
        />
      </TouchableOpacity>

      {expanded ? (
        <>
          <View style={s.divider} />
          <View style={s.body}>
            {meeting.agendaDiscussed ? (
              <View style={s.section}>
                <Text style={s.sectionLabel}>Agenda</Text>
                <Text style={s.sectionText}>{meeting.agendaDiscussed}</Text>
              </View>
            ) : null}
            {meeting.painPointsIdentified ? (
              <View style={s.section}>
                <Text style={s.sectionLabel}>Pain Points</Text>
                <Text style={s.sectionText}>{meeting.painPointsIdentified}</Text>
              </View>
            ) : null}
            {meeting.outcome ? (
              <View style={s.section}>
                <Text style={s.sectionLabel}>Outcome</Text>
                <Text style={s.sectionText}>{meeting.outcome}</Text>
              </View>
            ) : null}
            {meeting.nextStep ? (
              <View style={s.section}>
                <Text style={s.sectionLabel}>Next Step</Text>
                <Text style={s.sectionText}>{meeting.nextStep}</Text>
              </View>
            ) : null}
            <Text style={s.createdBy}>
              Added by {meeting.createdByName}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}
