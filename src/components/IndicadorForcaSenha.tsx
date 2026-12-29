import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../contexts/ThemeContext";
import { ThemeColors } from "../estilos/cores";
import { avaliarForcaSenha } from "../utils/validacoes";

type IndicadorForcaSenhaProps = {
  senha: string;
};

export function IndicadorForcaSenha({ senha }: IndicadorForcaSenhaProps) {
  const { colors, fontScale } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, fontScale),
    [colors, fontScale]
  );

  if (!senha) return null;

  const analise = avaliarForcaSenha(senha, colors);

  return (
    <View style={styles.feedbackContainer}>
      <View style={styles.barBackground}>
        <View
          style={[
            styles.barFill,
            {
              width: `${analise.progresso}%`,
              backgroundColor: analise.cor,
            },
          ]}
        />
      </View>
      <Text style={[styles.strengthLabel, { color: analise.cor }]}>
        {analise.label}
      </Text>
      {analise.requisitos.map((req, index) => (
        <Text
          key={index}
          style={[
            styles.checklistItem,
            { color: req.valido ? colors.primary : colors.textSecondary },
          ]}
        >
          {req.valido ? "✓" : "•"} {req.texto}
        </Text>
      ))}
    </View>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
    feedbackContainer: {
      marginBottom: 12,
      paddingHorizontal: 4,
    },
    barBackground: {
      height: 6,
      backgroundColor: colors.border,
      borderRadius: 3,
      overflow: "hidden",
      marginBottom: 6,
    },
    barFill: {
      height: "100%",
      borderRadius: 3,
    },
    strengthLabel: {
      fontSize: fs(12),
      fontWeight: "700",
      marginBottom: 4,
    },
    checklistItem: {
      fontSize: fs(12),
      lineHeight: fs(17),
      marginBottom: 2,
    },
  });
}
