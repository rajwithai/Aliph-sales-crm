import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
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
import {
  useGetDashboardSummary,
  useListLeads,
} from "@workspace/api-client-react";
import { KPICard } from "@/components/KPICard";
import { LeadCard } from "@/components/LeadCard";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, clearSession } = useAuth();
  const isWeb = Platform.OS === "web";

  const {
    data: summary,
    isLoading: summaryLoading,
    refetch: refetchSummary,
  } = useGetDashboardSummary();

  const {
    data: hotLeads,
    isLoading: leadsLoading,
    refetch: refetchLeads,
  } = useListLeads({ priority: "hot" });

  const isLoading = summaryLoading || leadsLoading;
  const onRefresh = () => {
    refetchSummary();
    refetchLeads();
  };

  const topPad = isWeb ? 67 : insets.top;

  const s = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingTop: topPad + 12,
      paddingHorizontal: 20,
      paddingBottom: 16,
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
    },
    greeting: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      marginBottom: 2,
    },
    title: {
      fontSize: 24,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    logoutBtn: {
      padding: 8,
      marginTop: 4,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      padding: 20,
      paddingTop: 4,
      gap: 24,
      paddingBottom: isWeb ? 100 : 100,
    },
    section: {
      gap: 12,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    sectionTitle: {
      fontSize: 13,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      textTransform: "uppercase",
      letterSpacing: 0.6,
    },
    seeAll: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.primary,
    },
    kpiRow: {
      flexDirection: "row",
      gap: 10,
    },
    kpiCol: {
      flex: 1,
      gap: 10,
    },
    loading: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 60,
    },
    empty: {
      alignItems: "center",
      paddingVertical: 32,
      gap: 8,
    },
    emptyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
    },
    todayBanner: {
      backgroundColor: colors.goldSubtle,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.goldBorder,
      padding: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    todayLeft: {
      flex: 1,
      gap: 2,
    },
    todayTitle: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    todaySubtitle: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
  });

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>{today}</Text>
          <Text style={s.title}>
            {user?.name?.split(" ")[0] ? `Hey, ${user.name.split(" ")[0]}` : "Dashboard"}
          </Text>
        </View>
        <TouchableOpacity
          style={s.logoutBtn}
          onPress={async () => {
            await clearSession();
            router.replace("/login");
          }}
        >
          <Feather name="log-out" size={20} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <TouchableOpacity
          style={s.todayBanner}
          onPress={() => router.push("/(tabs)/today")}
          activeOpacity={0.8}
        >
          <View style={s.todayLeft}>
            <Text style={s.todayTitle}>Today's Command Center</Text>
            <Text style={s.todaySubtitle}>
              {summary
                ? `${summary.followupsDueToday} follow-ups · ${summary.overdueFollowups} overdue`
                : "View urgent actions"}
            </Text>
          </View>
          <Feather name="arrow-right" size={18} color={colors.primary} />
        </TouchableOpacity>

        <View style={s.section}>
          <Text style={s.sectionTitle}>Pipeline</Text>
          {summaryLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : summary ? (
            <>
              <View style={s.kpiRow}>
                <KPICard
                  label="Total Leads"
                  value={summary.totalLeads}
                  onPress={() => router.push("/(tabs)/leads")}
                />
                <KPICard
                  label="Hot Leads"
                  value={summary.hotLeads}
                  accent
                  onPress={() => router.push("/(tabs)/leads")}
                />
              </View>
              <View style={s.kpiRow}>
                <KPICard
                  label="Follow-ups Today"
                  value={summary.followupsDueToday}
                  warn={summary.followupsDueToday > 0}
                  onPress={() => router.push("/(tabs)/today")}
                />
                <KPICard
                  label="Overdue"
                  value={summary.overdueFollowups}
                  warn={summary.overdueFollowups > 0}
                  onPress={() => router.push("/(tabs)/today")}
                />
              </View>
              <View style={s.kpiRow}>
                <KPICard
                  label="Proposals Waiting"
                  value={summary.proposalsWaiting ?? 0}
                  accent={(summary.proposalsWaiting ?? 0) > 0}
                />
                <KPICard
                  label="Converted"
                  value={summary.convertedLeads}
                />
              </View>
            </>
          ) : null}
        </View>

        <View style={s.divider} />

        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Hot Leads</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/leads")}>
              <Text style={s.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>
          {leadsLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : hotLeads && hotLeads.length > 0 ? (
            hotLeads.slice(0, 5).map((lead) => (
              <LeadCard key={lead.id} lead={lead} />
            ))
          ) : (
            <View style={s.empty}>
              <Feather name="thermometer" size={28} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No hot leads right now</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
