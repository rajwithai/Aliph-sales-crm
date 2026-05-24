import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";

interface KPICardProps {
  label: string;
  value: number | string;
  subtitle?: string;
  accent?: boolean;
  warn?: boolean;
  onPress?: () => void;
}

export function KPICard({ label, value, subtitle, accent, warn, onPress }: KPICardProps) {
  const colors = useColors();

  const valueColor = warn
    ? colors.destructive
    : accent
    ? colors.primary
    : colors.foreground;

  const s = StyleSheet.create({
    card: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: colors.radius,
      borderWidth: 1,
      borderColor: accent ? colors.goldBorder : colors.border,
      padding: 14,
      gap: 4,
    },
    value: {
      fontSize: 28,
      fontWeight: "700" as const,
      color: valueColor,
      fontFamily: "Inter_700Bold",
    },
    label: {
      fontSize: 11,
      fontWeight: "500" as const,
      color: colors.mutedForeground,
      fontFamily: "Inter_500Medium",
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    subtitle: {
      fontSize: 11,
      color: colors.mutedForeground,
      fontFamily: "Inter_400Regular",
      marginTop: 2,
    },
  });

  return (
    <TouchableOpacity
      style={s.card}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      <Text style={s.value}>{value}</Text>
      <Text style={s.label}>{label}</Text>
      {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
    </TouchableOpacity>
  );
}
