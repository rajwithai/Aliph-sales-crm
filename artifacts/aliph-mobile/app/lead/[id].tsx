import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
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
import {
  useGetLead,
  useListActivities,
  useListMeetingNotes,
  useUpdateLeadStage,
} from "@workspace/api-client-react";
import { ActivityItem } from "@/components/ActivityItem";
import { MeetingCard } from "@/components/MeetingCard";
import { StageBadge } from "@/components/StageBadge";
import { useColors } from "@/hooks/useColors";

type Tab = "overview" | "meetings" | "activity";

const STAGES = [
  "New Contact",
  "First Conversation Done",
  "Qualified",
  "Need Discovery Meeting",
  "Solution Fit Identified",
  "Meeting Confirmed",
  "Proposal/Demo Needed",
  "Proposal Sent",
  "Follow-up Required",
  "Negotiation/Decision",
  "Converted",
  "Long-Term Nurture",
  "Not Relevant/Closed",
];

export default function LeadDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const leadId = Number(id);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [showStageSheet, setShowStageSheet] = useState(false);

  const { data: lead, isLoading: leadLoading, refetch: refetchLead } = useGetLead(leadId);
  const { data: meetings, isLoading: meetingsLoading, refetch: refetchMeetings } = useListMeetingNotes(leadId);
  const { data: activities, isLoading: activitiesLoading, refetch: refetchActivities } = useListActivities(leadId);
  const { mutateAsync: updateStage, isPending: stageUpdating } = useUpdateLeadStage();

  const topPad = isWeb ? 67 : insets.top;

  const onRefresh = () => {
    refetchLead();
    refetchMeetings();
    refetchActivities();
  };

  const handleStageChange = async (stage: string) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await updateStage({ id: leadId, data: { stage } });
      setShowStageSheet(false);
      refetchLead();
    } catch {}
  };

  const priorityColor =
    lead?.priority === "hot"
      ? colors.hot
      : lead?.priority === "warm"
      ? colors.warm
      : lead?.priority === "normal"
      ? colors.normal
      : colors.mutedForeground;

  const formatDate = (d: string | null | undefined) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const s = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    navBar: {
      paddingTop: topPad + 4,
      paddingHorizontal: 16,
      paddingBottom: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    backBtn: {
      padding: 8,
    },
    navTitle: {
      flex: 1,
      fontSize: 16,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    hero: {
      padding: 20,
      gap: 8,
    },
    name: {
      fontSize: 22,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    orgRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    org: {
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    role: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    badgeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      flexWrap: "wrap",
      marginTop: 4,
    },
    priorityBadge: {
      backgroundColor: `${priorityColor}20`,
      borderRadius: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    priorityText: {
      fontSize: 11,
      fontFamily: "Inter_700Bold",
      color: priorityColor,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    stageBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    stageBtnText: {
      fontSize: 12,
      fontFamily: "Inter_500Medium",
      color: colors.primary,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
    },
    tabBar: {
      flexDirection: "row",
      paddingHorizontal: 16,
      gap: 4,
    },
    tabBtn: {
      flex: 1,
      paddingVertical: 12,
      alignItems: "center",
      borderBottomWidth: 2,
      borderBottomColor: "transparent",
    },
    tabBtnActive: {
      borderBottomColor: colors.primary,
    },
    tabBtnText: {
      fontSize: 13,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
    },
    tabBtnTextActive: {
      color: colors.primary,
      fontFamily: "Inter_600SemiBold",
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      padding: 16,
      gap: 12,
      paddingBottom: isWeb ? 100 : 100,
    },
    infoCard: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 12,
    },
    infoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: 8,
    },
    infoLabel: {
      fontSize: 12,
      fontFamily: "Inter_500Medium",
      color: colors.mutedForeground,
      flex: 1,
    },
    infoValue: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      flex: 2,
      textAlign: "right",
    },
    infoValueAccent: {
      color: colors.primary,
    },
    sectionTitle: {
      fontSize: 12,
      fontFamily: "Inter_600SemiBold",
      color: colors.mutedForeground,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 2,
    },
    notesBox: {
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      gap: 6,
    },
    notesText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      lineHeight: 21,
    },
    nextActionBox: {
      backgroundColor: colors.goldSubtle,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.goldBorder,
      padding: 14,
      gap: 6,
    },
    nextActionLabel: {
      fontSize: 11,
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    nextActionText: {
      fontSize: 14,
      fontFamily: "Inter_500Medium",
      color: colors.foreground,
      lineHeight: 20,
    },
    empty: {
      alignItems: "center",
      paddingVertical: 48,
      gap: 10,
    },
    emptyText: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    stageOverlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "flex-end",
    },
    stageSheet: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
      paddingTop: 12,
      paddingBottom: isWeb ? 34 : insets.bottom + 16,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    stageSheetHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      alignSelf: "center",
      marginBottom: 12,
    },
    stageSheetTitle: {
      fontSize: 15,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
      paddingHorizontal: 20,
      paddingBottom: 12,
    },
    stageItem: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingVertical: 14,
      gap: 10,
    },
    stageItemActive: {
      backgroundColor: colors.goldSubtle,
    },
    stageItemText: {
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      color: colors.foreground,
      flex: 1,
    },
    stageItemTextActive: {
      fontFamily: "Inter_600SemiBold",
      color: colors.primary,
    },
  });

  const TABS: { key: Tab; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "meetings", label: `Meetings${meetings?.length ? ` (${meetings.length})` : ""}` },
    { key: "activity", label: `Activity${activities?.length ? ` (${activities.length})` : ""}` },
  ];

  const renderOverview = () => {
    if (!lead) return null;
    return (
      <>
        {lead.nextAction ? (
          <View style={s.nextActionBox}>
            <Text style={s.nextActionLabel}>Next Action</Text>
            <Text style={s.nextActionText}>{lead.nextAction}</Text>
          </View>
        ) : null}

        <View style={s.infoCard}>
          <Text style={s.sectionTitle}>Contact</Text>
          {lead.email ? (
            <View style={s.infoRow}>
              <Text style={s.infoLabel}>Email</Text>
              <Text style={[s.infoValue, s.infoValueAccent]}>{lead.email}</Text>
            </View>
          ) : null}
          {lead.phone ? (
            <View style={s.infoRow}>
              <Text style={s.infoLabel}>Phone</Text>
              <Text style={s.infoValue}>{lead.phone}</Text>
            </View>
          ) : null}
          {lead.city ? (
            <View style={s.infoRow}>
              <Text style={s.infoLabel}>City</Text>
              <Text style={s.infoValue}>{lead.city}</Text>
            </View>
          ) : null}
          {lead.role ? (
            <View style={s.infoRow}>
              <Text style={s.infoLabel}>Role</Text>
              <Text style={s.infoValue}>{lead.role}</Text>
            </View>
          ) : null}
        </View>

        <View style={s.infoCard}>
          <Text style={s.sectionTitle}>Deal</Text>
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Owner</Text>
            <Text style={s.infoValue}>{lead.ownerName}</Text>
          </View>
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Lead Type</Text>
            <Text style={s.infoValue}>{lead.leadType}</Text>
          </View>
          {lead.estimatedValue ? (
            <View style={s.infoRow}>
              <Text style={s.infoLabel}>Est. Value</Text>
              <Text style={[s.infoValue, s.infoValueAccent]}>
                ${lead.estimatedValue.toLocaleString()}
              </Text>
            </View>
          ) : null}
          {lead.source ? (
            <View style={s.infoRow}>
              <Text style={s.infoLabel}>Source</Text>
              <Text style={s.infoValue}>{lead.source}</Text>
            </View>
          ) : null}
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Next Follow-up</Text>
            <Text style={s.infoValue}>{formatDate(lead.nextFollowupDate)}</Text>
          </View>
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>Created</Text>
            <Text style={s.infoValue}>{formatDate(lead.createdAt)}</Text>
          </View>
        </View>

        {lead.notes ? (
          <View style={s.notesBox}>
            <Text style={s.sectionTitle}>Notes</Text>
            <Text style={s.notesText}>{lead.notes}</Text>
          </View>
        ) : null}
      </>
    );
  };

  const renderMeetings = () => {
    if (meetingsLoading) return <ActivityIndicator color={colors.primary} />;
    if (!meetings?.length) {
      return (
        <View style={s.empty}>
          <Feather name="calendar" size={28} color={colors.mutedForeground} />
          <Text style={s.emptyText}>No meeting notes yet</Text>
        </View>
      );
    }
    return meetings.map((m) => <MeetingCard key={m.id} meeting={m} />);
  };

  const renderActivity = () => {
    if (activitiesLoading) return <ActivityIndicator color={colors.primary} />;
    if (!activities?.length) {
      return (
        <View style={s.empty}>
          <Feather name="activity" size={28} color={colors.mutedForeground} />
          <Text style={s.emptyText}>No activity yet</Text>
        </View>
      );
    }
    return activities.map((a, i) => (
      <ActivityItem key={a.id} activity={a} isLast={i === activities.length - 1} />
    ));
  };

  return (
    <View style={s.container}>
      <View style={s.navBar}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={s.navTitle} numberOfLines={1}>
          {leadLoading ? "Loading…" : (lead?.fullName ?? "Lead")}
        </Text>
        {stageUpdating ? (
          <ActivityIndicator color={colors.primary} size="small" />
        ) : null}
      </View>

      {leadLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : !lead ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: colors.mutedForeground }}>Lead not found</Text>
        </View>
      ) : (
        <>
          <View style={s.hero}>
            <Text style={s.name}>{lead.fullName}</Text>
            <View style={s.orgRow}>
              <Text style={s.org}>{lead.organization}</Text>
              {lead.role ? <Text style={s.role}>· {lead.role}</Text> : null}
            </View>
            <View style={s.badgeRow}>
              <View style={s.priorityBadge}>
                <Text style={s.priorityText}>{lead.priority}</Text>
              </View>
              <StageBadge stage={lead.stage} small />
              <TouchableOpacity
                style={s.stageBtn}
                onPress={() => setShowStageSheet(true)}
              >
                <Feather name="edit-2" size={12} color={colors.primary} />
                <Text style={s.stageBtnText}>Change stage</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={s.divider} />

          <View style={s.tabBar}>
            {TABS.map((tab) => (
              <TouchableOpacity
                key={tab.key}
                style={[s.tabBtn, activeTab === tab.key && s.tabBtnActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text
                  style={[
                    s.tabBtnText,
                    activeTab === tab.key && s.tabBtnTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={s.divider} />

          <ScrollView
            style={s.scroll}
            contentContainerStyle={s.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={leadLoading || meetingsLoading || activitiesLoading}
                onRefresh={onRefresh}
                tintColor={colors.primary}
              />
            }
          >
            {activeTab === "overview" && renderOverview()}
            {activeTab === "meetings" && renderMeetings()}
            {activeTab === "activity" && renderActivity()}
          </ScrollView>

          {showStageSheet ? (
            <TouchableOpacity
              style={s.stageOverlay}
              activeOpacity={1}
              onPress={() => setShowStageSheet(false)}
            >
              <TouchableOpacity activeOpacity={1} onPress={() => {}}>
                <View style={s.stageSheet}>
                  <View style={s.stageSheetHandle} />
                  <Text style={s.stageSheetTitle}>Move to Stage</Text>
                  <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                    {STAGES.map((stage) => (
                      <TouchableOpacity
                        key={stage}
                        style={[
                          s.stageItem,
                          lead.stage === stage && s.stageItemActive,
                        ]}
                        onPress={() => handleStageChange(stage)}
                      >
                        <Text
                          style={[
                            s.stageItemText,
                            lead.stage === stage && s.stageItemTextActive,
                          ]}
                        >
                          {stage}
                        </Text>
                        {lead.stage === stage ? (
                          <Feather name="check" size={16} color={colors.primary} />
                        ) : null}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </TouchableOpacity>
            </TouchableOpacity>
          ) : null}
        </>
      )}
    </View>
  );
}
