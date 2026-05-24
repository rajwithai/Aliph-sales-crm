import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGetTodayCommandCenter } from "@workspace/api-client-react";
import { ActionCard } from "@/components/ActionCard";
import { LeadCard } from "@/components/LeadCard";
import { useColors } from "@/hooks/useColors";

type Section =
  | "actions"
  | "overdueFollowups"
  | "todayFollowups"
  | "hotLeads"
  | "proposalsWaiting";

const SECTIONS: { key: Section; label: string; icon: string }[] = [
  { key: "actions", label: "Top Actions", icon: "zap" },
  { key: "overdueFollowups", label: "Overdue", icon: "alert-triangle" },
  { key: "todayFollowups", label: "Due Today", icon: "clock" },
  { key: "hotLeads", label: "Hot Leads", icon: "thermometer" },
  { key: "proposalsWaiting", label: "Proposals", icon: "file-text" },
];

export default function TodayScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const [activeSection, setActiveSection] = useState<Section>("actions");

  const { data: today, isLoading, refetch } = useGetTodayCommandCenter();

  const topPad = isWeb ? 67 : insets.top;

  const sectionCount: Record<Section, number> = {
    actions: today?.topActions?.length ?? 0,
    overdueFollowups: today?.overdueFollowups?.length ?? 0,
    todayFollowups: today?.todayFollowups?.length ?? 0,
    hotLeads: today?.hotLeads?.length ?? 0,
    proposalsWaiting: today?.proposalsWaiting?.length ?? 0,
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
    subtitle: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    tabs: {
      flexDirection: "row",
      paddingHorizontal: 20,
      gap: 8,
    },
    tabScrollContent: {
      flexDirection: "row",
      gap: 8,
    },
    tabChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 20,
      backgroundColor: colors.muted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tabChipActive: {
      backgroundColor: colors.goldSubtle,
      borderColor: colors.goldBorder,
    },
    tabLabel: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
    tabLabelActive: {
      color: colors.primary,
    },
    badge: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 5,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeDanger: {
      backgroundColor: colors.destructive,
    },
    badgeText: {
      fontSize: 10,
      fontFamily: "Inter_700Bold",
      color: colors.primaryForeground,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginHorizontal: 20,
      marginVertical: 12,
    },
    scroll: {
      flex: 1,
    },
    content: {
      padding: 20,
      paddingTop: 4,
      gap: 10,
      paddingBottom: isWeb ? 100 : 100,
    },
    loading: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 60,
    },
    empty: {
      alignItems: "center",
      paddingVertical: 48,
      gap: 10,
    },
    emptyTitle: {
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    emptyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    sectionBanner: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    bannerLabel: {
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    bannerCount: {
      fontSize: 20,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
  });

  const today2 = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={s.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      );
    }
    if (!today) return null;

    let items: React.ReactNode[] = [];

    if (activeSection === "actions") {
      if (!today.topActions?.length) {
        return (
          <View style={s.empty}>
            <Feather name="check-circle" size={32} color={colors.mutedForeground} />
            <Text style={s.emptyTitle}>All clear!</Text>
            <Text style={s.emptyText}>No urgent actions today.</Text>
          </View>
        );
      }
      items = today.topActions.map((action, i) => (
        <ActionCard key={action.leadId} action={action} index={i} />
      ));
    } else if (activeSection === "overdueFollowups") {
      const list = today.overdueFollowups ?? [];
      if (!list.length) {
        return (
          <View style={s.empty}>
            <Feather name="check-circle" size={32} color={colors.mutedForeground} />
            <Text style={s.emptyTitle}>No overdue follow-ups</Text>
            <Text style={s.emptyText}>You're on top of things.</Text>
          </View>
        );
      }
      items = list.map((lead) => <LeadCard key={lead.id} lead={lead} />);
    } else if (activeSection === "todayFollowups") {
      const list = today.todayFollowups ?? [];
      if (!list.length) {
        return (
          <View style={s.empty}>
            <Feather name="check-circle" size={32} color={colors.mutedForeground} />
            <Text style={s.emptyTitle}>No follow-ups today</Text>
            <Text style={s.emptyText}>Nothing due today.</Text>
          </View>
        );
      }
      items = list.map((lead) => <LeadCard key={lead.id} lead={lead} />);
    } else if (activeSection === "hotLeads") {
      const list = today.hotLeads ?? [];
      if (!list.length) {
        return (
          <View style={s.empty}>
            <Feather name="thermometer" size={32} color={colors.mutedForeground} />
            <Text style={s.emptyTitle}>No hot leads</Text>
          </View>
        );
      }
      items = list.map((lead) => <LeadCard key={lead.id} lead={lead} />);
    } else if (activeSection === "proposalsWaiting") {
      const list = today.proposalsWaiting ?? [];
      if (!list.length) {
        return (
          <View style={s.empty}>
            <Feather name="file-text" size={32} color={colors.mutedForeground} />
            <Text style={s.emptyTitle}>No proposals waiting</Text>
          </View>
        );
      }
      items = list.map((lead) => <LeadCard key={lead.id} lead={lead} />);
    }

    return <>{items}</>;
  };

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Command Center</Text>
        <Text style={s.subtitle}>{today2}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[s.tabScrollContent, { paddingHorizontal: 20 }]}
      >
        {SECTIONS.map((sec) => {
          const count = sectionCount[sec.key];
          const isActive = activeSection === sec.key;
          const isDanger = sec.key === "overdueFollowups" && count > 0;

          return (
            <TouchableOpacity
              key={sec.key}
              style={[s.tabChip, isActive && s.tabChipActive]}
              onPress={() => setActiveSection(sec.key)}
            >
              <Feather
                name={sec.icon as any}
                size={13}
                color={isActive ? colors.primary : colors.mutedForeground}
              />
              <Text style={[s.tabLabel, isActive && s.tabLabelActive]}>
                {sec.label}
              </Text>
              {count > 0 ? (
                <View style={[s.badge, isDanger && s.badgeDanger]}>
                  <Text style={s.badgeText}>{count}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={s.divider} />

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
      >
        {renderContent()}
      </ScrollView>
    </View>
  );
}
