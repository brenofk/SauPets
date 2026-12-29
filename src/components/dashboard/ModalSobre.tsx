import React, { useMemo } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../contexts/ThemeContext";
import { ThemeColors } from "../../estilos/cores";

type ModalSobreProps = {
  visible: boolean;
  onClose: () => void;
};

export function ModalSobre({ visible, onClose }: ModalSobreProps) {
  const { colors, fontScale } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, fontScale),
    [colors, fontScale]
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sobreCard} onPress={(e) => e.stopPropagation()}>
          <View style={styles.sobreHeader}>
            <View style={styles.sobreBadge}>
              <Ionicons name="paw" size={26} color={colors.primary} />
            </View>
            <Text style={styles.sobreTitle}>SauPet</Text>
            <View style={styles.sobreVersionBadge}>
              <Text style={styles.sobreVersionText}>v1.0.0</Text>
            </View>
          </View>

          <Text style={styles.sobreDesc}>
            Aplicativo desenvolvido com propósito educacional para auxiliar
            tutores no gerenciamento da saúde, cadastro e carteira vacinal de
            seus pets de forma prática e organizada.
          </Text>

          <View style={styles.sobreCreditsBox}>
            <Ionicons name="heart-outline" size={16} color={colors.primary} />
            <Text style={styles.sobreCreditsText}>
              Desenvolvido para a comunidade SauPet • Projeto Educacional
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.sobreCloseBtn}
            onPress={onClose}
          >
            <Text style={styles.sobreCloseText}>Fechar</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "rgba(15, 23, 42, 0.45)",
    },
    sobreCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 24,
      borderRadius: 20,
      width: "90%",
      maxWidth: 380,
      alignItems: "center",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.16,
      shadowRadius: 20,
      elevation: 10,
    },
    sobreHeader: {
      alignItems: "center",
      marginBottom: 14,
    },
    sobreBadge: {
      width: 54,
      height: 54,
      borderRadius: 16,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 10,
    },
    sobreTitle: {
      fontSize: fs(22),
      fontWeight: "800",
      color: colors.textPrimary,
    },
    sobreVersionBadge: {
      marginTop: 6,
      backgroundColor: colors.primaryLight,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 12,
    },
    sobreVersionText: {
      fontSize: fs(12),
      fontWeight: "700",
      color: colors.primary,
    },
    sobreDesc: {
      fontSize: fs(14),
      color: colors.textSecondary,
      textAlign: "center",
      lineHeight: fs(20),
      marginBottom: 16,
    },
    sobreCreditsBox: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 18,
      width: "100%",
      justifyContent: "center",
    },
    sobreCreditsText: {
      fontSize: fs(12),
      fontWeight: "600",
      color: colors.textPrimary,
      flexShrink: 1,
      textAlign: "center",
    },
    sobreCloseBtn: {
      width: "100%",
      backgroundColor: colors.primary,
      paddingVertical: 12,
      borderRadius: 12,
      alignItems: "center",
    },
    sobreCloseText: {
      fontSize: fs(14),
      fontWeight: "700",
      color: "#FFFFFF",
    },
  });
}
