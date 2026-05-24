import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useListReminders,
  useUpdateReminder,
} from "@workspace/api-client-react";
import { useColors } from "@/hooks/useColors";
import type { Reminder } from "@workspace/api-client-react";

const STATUS_FILTERS = [
  { label: "Pending", value: "pending" },
  { label: "Snoozed", value: "snoozed" },
  { label: "Done", value: "done" },
];

export default function RemindersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const [filter, setFilter] = useState("pending");

  const { data: reminders, isLoading, refetch } = useListReminders({ status: filter });
  const { mutateAsync: updateReminder } = useUpdateReminder();

  const topPad = isWeb ? 67 : insets.top;

  const formatDue = (d: string | null | undefined) => {
    if (!d) return null;
    const date = new Date(d);
    const now = new Date();
    const isOverdue = date < now;
    const formatted = date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
    return { formatted, isOverdue };
  };

  const handleDone = async (reminder: Reminder) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await updateReminder({ id: reminder.id, data: { status: "done" } });
      refetch();
    } catch {}
  };

  const handleDismiss = async (reminder: Reminder) => {
    try {
      await updateReminder({ id: reminder.id, data: { status: "dismissed" } });
      refetch();
    } catch {}
  };

  const s = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingTop: topPad + 12,
      paddingHorizontal: 20,
      paddingBottom: 12,
      gap: 12,
    },
    title: {
      fontSize: 24,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    filterRow: {
      flexDirection: "row",
      gap: 8,
    },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: colors.muted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    filterChipActive: {
      backgroundColor: colors.goldSubtle,
      borderColor: colors.goldBorder,
    },
    filterChipText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
    filterChipTextActive: {
      color: colors.primary,
    },
    list: {
      flex: 1,
    },
    listContent: {
      padding: 16,
      gap: 10,
      paddingBottom: isWeb ? 100 : 100,
    },
    reminderCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 8,
    },
    reminderCardOverdue: {
      borderColor: `${colors.destructive}40`,
    },
    cardHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
    },
    iconBox: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.goldSubtle,
      alignItems: "center",
      justifyContent: "center",
    },
    cardMain: {
      flex: 1,
      gap: 2,
    },
    leadName: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    org: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    typeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexWrap: "wrap",
    },
    reminderType: {
      fontSize: 12,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
      backgroundColor: colors.muted,
      borderRadius: 4,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    dueText: {
      fontSize: 12,
      fontFamily: "Inter_400Regular",
    },
    actions: {
      flexDirection: "row",
      gap: 8,
    },
    actionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingVertical: 8,
      borderRadius: colors.radius,
      backgroundColor: colors.muted,
    },
    doneBtn: {
      backgroundColor: colors.goldSubtle,
      borderWidth: 1,
      borderColor: colors.goldBorder,
    },
    actionBtnText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
    doneBtnText: {
      color: colors.primary,
    },
    empty: {
      alignItems: "center",
      paddingVertical: 60,
      gap: 10,
    },
    emptyText: {
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    loading: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 60,
    },
  });

  const renderItem = ({ item }: { item: Reminder }) => {
    const due = formatDue(item.dueAt);
    const isOverdue = due?.isOverdue ?? false;

    return (
      <View style={[s.reminderCard, isOverdue && s.reminderCardOverdue]}>
        <View style={s.cardHeader}>
          <View style={s.iconBox}>
            <Feather name="bell" size={16} color={colors.primary} />
          </View>
          <View style={s.cardMain}>
            <TouchableOpacity onPress={() => router.push(`/lead/${item.leadId}`)}>
              <Text style={s.leadName}>{item.leadName}</Text>
            </TouchableOpacity>
            <Text style={s.org}>{item.organization}</Text>
          </View>
        </View>
        <View style={s.typeRow}>
          <Text style={s.reminderType}>{item.reminderType}</Text>
          {due ? (
            <Text
              style={[
                s.dueText,
                { color: isOverdue ? colors.destructive : colors.mutedForeground },
              ]}
            >
              {isOverdue ? "Overdue: " : "Due: "}
              {due.formatted}
            </Text>
          ) : null}
        </View>
        {filter === "pending" ? (
          <View style={s.actions}>
            <TouchableOpacity
              style={[s.actionBtn, s.doneBtn]}
              onPress={() => handleDone(item)}
            >
              <Feather name="check" size={14} color={colors.primary} />
              <Text style={[s.actionBtnText, s.doneBtnText]}>Done</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.actionBtn}
              onPress={() => handleDismiss(item)}
            >
              <Feather name="x" size={14} color={colors.mutedForeground} />
              <Text style={s.actionBtnText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Reminders</Text>
        <View style={s.filterRow}>
          {STATUS_FILTERS.map((f) => (
            <TouchableOpacity
              key={f.value}
              style={[s.filterChip, filter === f.value && s.filterChipActive]}
              onPress={() => setFilter(f.value)}
            >
              <Text
                style={[
                  s.filterChipText,
                  filter === f.value && s.filterChipTextActive,
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={s.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : (
        <FlatList
          style={s.list}
          contentContainerStyle={s.listContent}
          data={reminders ?? []}
          renderItem={renderItem}
          keyExtractor={(item) => String(item.id)}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refetch}
              tintColor={colors.primary}
            />
          }
          scrollEnabled={!!(reminders && reminders.length > 0)}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={s.empty}>
              <Feather name="bell-off" size={32} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No {filter} reminders</Text>
            </View>
          }
        />
      )}
    </View>
  );
}
