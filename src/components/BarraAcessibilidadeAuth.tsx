import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../contexts/ThemeContext";
import {
  ColorBlindMode,
  FontScaleMode,
  ThemeColors,
} from "../estilos/cores";

const OPCOES_DALTONISMO: {
  id: ColorBlindMode;
  titulo: string;
  descricao: string;
}[] = [
  {
    id: "none",
    titulo: "Padrão",
    descricao: "Cores originais do aplicativo",
  },
  {
    id: "red-green",
    titulo: "Vermelho / Verde",
    descricao: "Deuteranomalia, Deuteranopia, Protanomalia e Protanopia",
  },
  {
    id: "blue-yellow",
    titulo: "Azul / Amarelo",
    descricao: "Tritanomalia e Tritanopia",
  },
];

const OPCOES_FONTE: {
  id: FontScaleMode;
  label: string;
  pct: string;
}[] = [
  { id: "normal", label: "Normal", pct: "100%" },
  { id: "large", label: "Grande", pct: "115%" },
  { id: "extra-large", label: "Extra grande", pct: "130%" },
];

export function BarraAcessibilidadeAuth() {
  const {
    isDark,
    colors,
    toggleTheme,
    colorBlindMode,
    setColorBlindMode,
    highContrast,
    setHighContrast,
    fontScaleMode,
    fontScale,
    setFontScaleMode,
  } = useTheme();

  const [modalVisible, setModalVisible] = useState(false);
  const styles = useMemo(
    () => createStyles(colors, fontScale),
    [colors, fontScale]
  );

  return (
    <>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Abrir opções de acessibilidade"
          style={styles.iconButton}
          activeOpacity={0.75}
        >
          <Ionicons
            name="accessibility-outline"
            size={22}
            color={colors.textPrimary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={toggleTheme}
          accessibilityRole="button"
          accessibilityLabel={
            isDark ? "Mudar para modo claro" : "Mudar para modo escuro"
          }
          style={styles.iconButton}
          activeOpacity={0.75}
        >
          <Ionicons
            name={isDark ? "sunny-outline" : "moon-outline"}
            size={22}
            color={colors.textPrimary}
          />
        </TouchableOpacity>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={styles.modalCard}>
                <View style={styles.modalHeader}>
                  <View style={styles.modalTitleRow}>
                    <View style={styles.modalTitleBadge}>
                      <Ionicons
                        name="accessibility-outline"
                        size={20}
                        color={colors.primary}
                      />
                    </View>
                    <Text style={styles.modalTitle}>Acessibilidade</Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => setModalVisible(false)}
                    accessibilityRole="button"
                    accessibilityLabel="Fechar opções de acessibilidade"
                    style={styles.closeButton}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name="close-outline"
                      size={22}
                      color={colors.textPrimary}
                    />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.modalScrollContent}
                >
                  <Text style={styles.sectionLabel}>Daltonismo</Text>
                  <View style={styles.optionList}>
                    {OPCOES_DALTONISMO.map((opcao) => {
                      const ativo = colorBlindMode === opcao.id;
                      return (
                        <TouchableOpacity
                          key={opcao.id}
                          onPress={() => setColorBlindMode(opcao.id)}
                          accessibilityRole="button"
                          accessibilityLabel={`Modo de daltonismo ${opcao.titulo}: ${opcao.descricao}`}
                          accessibilityState={{ selected: ativo }}
                          style={[
                            styles.optionCard,
                            ativo && styles.optionCardActive,
                          ]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.optionTitle,
                                ativo && styles.optionTitleActive,
                              ]}
                            >
                              {opcao.titulo}
                            </Text>
                            <Text style={styles.optionDesc}>
                              {opcao.descricao}
                            </Text>
                          </View>
                          {ativo && (
                            <Ionicons
                              name="checkmark-circle"
                              size={22}
                              color={colors.primary}
                            />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={[styles.sectionLabel, { marginTop: 16 }]}>
                    Tamanho da fonte
                  </Text>
                  <View style={styles.chipRow}>
                    {OPCOES_FONTE.map((opcao) => {
                      const ativo = fontScaleMode === opcao.id;
                      return (
                        <TouchableOpacity
                          key={opcao.id}
                          onPress={() => setFontScaleMode(opcao.id)}
                          accessibilityRole="button"
                          accessibilityLabel={`Tamanho da fonte ${opcao.label} (${opcao.pct})`}
                          accessibilityState={{ selected: ativo }}
                          style={[styles.chip, ativo && styles.chipActive]}
                        >
                          <Text
                            style={[
                              styles.chipText,
                              ativo && styles.chipTextActive,
                            ]}
                          >
                            {opcao.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <Text style={[styles.sectionLabel, { marginTop: 16 }]}>
                    Contraste
                  </Text>
                  <View style={styles.switchRow}>
                    <View style={styles.switchIconBox}>
                      <Ionicons
                        name="contrast-outline"
                        size={20}
                        color={colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.switchTitle}>Alto contraste</Text>
                      <Text style={styles.switchDesc}>
                        Aumenta o contraste de fundos, textos e bordas para
                        facilitar a leitura
                      </Text>
                    </View>
                    <Switch
                      value={highContrast}
                      onValueChange={setHighContrast}
                      accessibilityRole="switch"
                      accessibilityLabel="Ativar alto contraste"
                      accessibilityState={{ checked: highContrast }}
                      trackColor={{
                        false: colors.border,
                        true: colors.primaryLight,
                      }}
                      thumbColor={
                        highContrast ? colors.primary : colors.textSecondary
                      }
                    />
                  </View>
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
    topBar: {
      width: "100%",
      maxWidth: 460,
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingTop: Platform.OS === "web" ? 4 : 8,
      marginBottom: 14,
    },
    iconButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(15, 23, 42, 0.45)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    modalCard: {
      width: "100%",
      maxWidth: 420,
      maxHeight: "88%",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      padding: 20,
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.16,
      shadowRadius: 20,
      elevation: 10,
    },
    modalHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    modalTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      flex: 1,
    },
    modalTitleBadge: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },
    modalTitle: {
      fontSize: fs(18),
      fontWeight: "700",
      color: colors.textPrimary,
    },
    closeButton: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    modalScrollContent: {
      paddingBottom: 4,
    },
    sectionLabel: {
      fontSize: fs(13),
      fontWeight: "700",
      color: colors.textPrimary,
      marginBottom: 8,
    },
    optionList: {
      gap: 8,
    },
    optionCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.bg,
    },
    optionCardActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    optionTitle: {
      fontSize: fs(14),
      fontWeight: "700",
      color: colors.textPrimary,
    },
    optionTitleActive: {
      color: colors.primary,
    },
    optionDesc: {
      fontSize: fs(12),
      lineHeight: fs(16),
      color: colors.textSecondary,
      marginTop: 2,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    chip: {
      flex: 1,
      minWidth: 92,
      minHeight: 40,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 9,
      paddingHorizontal: 10,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.bg,
    },
    chipActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    chipText: {
      fontSize: fs(13),
      fontWeight: "600",
      color: colors.textSecondary,
      textAlign: "center",
    },
    chipTextActive: {
      color: colors.primary,
      fontWeight: "700",
    },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.bg,
    },
    switchIconBox: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },
    switchTitle: {
      fontSize: fs(14),
      fontWeight: "600",
      color: colors.textPrimary,
    },
    switchDesc: {
      fontSize: fs(12),
      lineHeight: fs(16),
      color: colors.textSecondary,
      marginTop: 2,
    },
  });
}
