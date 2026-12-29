import React, { useMemo, useState } from "react";
import {
  Platform,
  StyleProp,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../contexts/ThemeContext";
import { ThemeColors } from "../estilos/cores";

type InputSenhaProps = {
  value: string;
  onChangeText: (texto: string) => void;
  placeholder?: string;
  temErro?: boolean;
  mostrarIconeCadeado?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

export function InputSenha({
  value,
  onChangeText,
  placeholder = "Sua senha",
  temErro = false,
  mostrarIconeCadeado = false,
  containerStyle,
}: InputSenhaProps) {
  const { colors, fontScale } = useTheme();
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const styles = useMemo(
    () => createStyles(colors, fontScale),
    [colors, fontScale]
  );

  return (
    <View
      style={[
        styles.container,
        temErro && styles.containerError,
        containerStyle,
      ]}
    >
      {mostrarIconeCadeado && (
        <Ionicons
          name="lock-closed-outline"
          size={20}
          color={colors.textSecondary}
          style={styles.leftIcon}
        />
      )}
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        secureTextEntry={!mostrarSenha}
        value={value}
        onChangeText={onChangeText}
      />
      <TouchableOpacity
        onPress={() => setMostrarSenha((prev) => !prev)}
        accessibilityRole="button"
        accessibilityLabel={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
        style={styles.eyeButton}
      >
        <Ionicons
          name={mostrarSenha ? "eye-off-outline" : "eye-outline"}
          size={20}
          color={colors.primary}
        />
      </TouchableOpacity>
    </View>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      borderRadius: 12,
      marginBottom: 12,
      paddingHorizontal: 12,
    },
    containerError: {
      borderColor: colors.danger,
      borderWidth: 1.5,
    },
    leftIcon: {
      marginRight: 8,
    },
    input: {
      flex: 1,
      paddingVertical: 11,
      fontSize: fs(14),
      color: colors.textPrimary,
      ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
    },
    eyeButton: {
      paddingLeft: 8,
      paddingVertical: 4,
    },
  });
}
