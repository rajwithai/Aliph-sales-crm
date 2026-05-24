import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useListLeads } from "@workspace/api-client-react";
import { LeadCard } from "@/components/LeadCard";
import { useColors } from "@/hooks/useColors";
import type { Lead } from "@workspace/api-client-react";

const PRIORITY_FILTERS = [
  { label: "All", value: undefined },
  { label: "Hot", value: "hot" },
  { label: "Warm", value: "warm" },
  { label: "Normal", value: "normal" },
];

export default function LeadsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string | undefined>(undefined);

  const { data: leads, isLoading, refetch } = useListLeads({
    ...(search ? { search } : {}),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
  });

  const topPad = isWeb ? 67 : insets.top;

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
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    title: {
      fontSize: 24,
      fontFamily: "Inter_700Bold",
      color: colors.foreground,
    },
    count: {
      fontSize: 14,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
    },
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.input,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      color: colors.foreground,
      fontSize: 15,
      fontFamily: "Inter_400Regular",
      paddingVertical: 12,
    },
    clearBtn: {
      padding: 4,
    },
    filterRow: {
      flexDirection: "row",
      gap: 8,
    },
    filterChip: {
      paddingHorizontal: 12,
      paddingVertical: 6,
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
    loading: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 60,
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
    emptyHint: {
      fontSize: 13,
      fontFamily: "Inter_400Regular",
      color: colors.mutedForeground,
      opacity: 0.6,
    },
    divider: {
      height: 10,
    },
  });

  const renderItem = ({ item }: { item: Lead }) => <LeadCard lead={item} />;
  const keyExtractor = (item: Lead) => String(item.id);

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View style={s.titleRow}>
          <Text style={s.title}>Leads</Text>
          <Text style={s.count}>
            {isLoading ? "–" : `${leads?.length ?? 0} total`}
          </Text>
        </View>

        <View style={s.searchBar}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search name, company..."
            placeholderTextColor={colors.mutedForeground}
            autoCapitalize="none"
            autoCorrect={false}
            testID="leads-search"
          />
          {search ? (
            <TouchableOpacity style={s.clearBtn} onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={s.filterRow}>
          {PRIORITY_FILTERS.map((f) => (
            <TouchableOpacity
              key={f.label}
              style={[
                s.filterChip,
                priorityFilter === f.value && s.filterChipActive,
              ]}
              onPress={() => setPriorityFilter(f.value)}
            >
              <Text
                style={[
                  s.filterChipText,
                  priorityFilter === f.value && s.filterChipTextActive,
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
          data={leads ?? []}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          ItemSeparatorComponent={() => <View style={s.divider} />}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refetch}
              tintColor={colors.primary}
            />
          }
          scrollEnabled={!!(leads && leads.length > 0)}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={s.empty}>
              <Feather name="users" size={32} color={colors.mutedForeground} />
              <Text style={s.emptyText}>No leads found</Text>
              {search ? (
                <Text style={s.emptyHint}>Try adjusting your search</Text>
              ) : null}
            </View>
          }
        />
      )}
    </View>
  );
}
