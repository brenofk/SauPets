import React, { useMemo } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../contexts/ThemeContext";
import { ThemeColors } from "../estilos/cores";

type MensagemErroCampoProps = {
  mensagem?: string | null;
  style?: StyleProp<ViewStyle>;
};

export function MensagemErroCampo({ mensagem, style }: MensagemErroCampoProps) {
  const { colors, fontScale } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, fontScale),
    [colors, fontScale]
  );

  if (!mensagem) return null;

  const iconSize = Math.round(14 * fontScale);

  return (
    <View style={[styles.container, style]} accessibilityRole="alert">
      <Ionicons
        name="alert-circle-outline"
        size={iconSize}
        color={colors.danger}
        style={styles.icon}
      />
      <Text style={styles.text}>{mensagem}</Text>
    </View>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 6,
      marginBottom: 10,
    },
    icon: {
      marginTop: 2,
    },
    text: {
      flex: 1,
      flexShrink: 1,
      color: colors.danger,
      fontSize: fs(12),
      lineHeight: fs(17),
      fontWeight: "500",
      textAlign: "left",
    },
  });
}
