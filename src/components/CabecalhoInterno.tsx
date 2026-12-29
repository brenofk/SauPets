import React, { useMemo } from "react";
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme } from "../contexts/ThemeContext";
import { ThemeColors } from "../estilos/cores";
import { RootStackParamList } from "../routes/AppRoutes";

type CabecalhoInternoProps = {
  titulo: string;
  subtitulo: string;
  isDesktop: boolean;
  openMenu: () => void;
  abrirMenuAoVoltar?: boolean;
  fallbackRoute?: "Dashboard" | "TelaConfiguracao";
  mostrarVoltarNoDesktop?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

export function CabecalhoInterno({
  titulo,
  subtitulo,
  isDesktop,
  openMenu,
  abrirMenuAoVoltar = false,
  fallbackRoute = "Dashboard",
  mostrarVoltarNoDesktop = false,
  containerStyle,
}: CabecalhoInternoProps) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, fontScale } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, fontScale),
    [colors, fontScale]
  );

  const handleVoltar = () => {
    if (abrirMenuAoVoltar && !isDesktop) {
      navigation.navigate("Dashboard", { abrirMenuAoVoltar: true });
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate(fallbackRoute);
    }
  };

  return (
    <View style={[styles.header, containerStyle]}>
      {(!isDesktop || mostrarVoltarNoDesktop) && (
        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleVoltar}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        >
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
      )}
      <View style={styles.textGroup}>
        <Text style={styles.title}>{titulo}</Text>
        <Text style={styles.subtitle}>{subtitulo}</Text>
      </View>
      {!isDesktop && (
        <TouchableOpacity
          style={styles.iconButton}
          onPress={openMenu}
          accessibilityRole="button"
          accessibilityLabel="Abrir menu lateral"
        >
          <Ionicons name="menu-outline" size={26} color={colors.textPrimary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      marginBottom: 20,
      width: "100%",
    },
    iconButton: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: "center",
      alignItems: "center",
    },
    textGroup: {
      flex: 1,
    },
    title: {
      fontSize: fs(20),
      fontWeight: "700",
      color: colors.textPrimary,
    },
    subtitle: {
      fontSize: fs(13),
      color: colors.textSecondary,
      marginTop: 2,
    },
  });
}
