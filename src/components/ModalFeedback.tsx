// src/components/ModalFeedback.tsx
import React, { useEffect, useMemo, useRef } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors } from "../estilos/cores";
import { useTheme } from "../contexts/ThemeContext";

export type TipoFeedback = "sucesso" | "erro" | "confirmacao";

type ModalFeedbackProps = {
  visible: boolean;
  tipo?: TipoFeedback;
  titulo: string;
  mensagem: string;
  textoBotaoConfirmar?: string;
  textoBotaoCancelar?: string;
  onConfirmar?: () => void;
  onFechar: () => void;
  carregando?: boolean;
  autoCloseMs?: number;
};

export default function ModalFeedback({
  visible,
  tipo = "sucesso",
  titulo,
  mensagem,
  textoBotaoConfirmar,
  textoBotaoCancelar = "Cancelar",
  onConfirmar,
  onFechar,
  carregando = false,
  autoCloseMs,
}: ModalFeedbackProps): React.ReactElement {
  const { colors, fontScale } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const iconScaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (visible) {
      scaleAnim.setValue(0.8);
      opacityAnim.setValue(0);
      iconScaleAnim.setValue(0);

      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 120,
          useNativeDriver: true,
        }),
      ]).start(() => {
        Animated.spring(iconScaleAnim, {
          toValue: 1,
          friction: 5,
          tension: 140,
          useNativeDriver: true,
        }).start();
      });

      if (autoCloseMs && tipo !== "confirmacao") {
        timer = setTimeout(() => {
          onFechar();
        }, autoCloseMs);
      }
    } else {
      opacityAnim.setValue(0);
      scaleAnim.setValue(0.8);
      iconScaleAnim.setValue(0);
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [
    visible,
    autoCloseMs,
    tipo,
    onFechar,
    scaleAnim,
    opacityAnim,
    iconScaleAnim,
  ]);

  const ehConfirmacao = tipo === "confirmacao";
  const ehErro = tipo === "erro";
  const ehPerigo = ehConfirmacao || ehErro;

  const iconeNome: keyof typeof Ionicons.glyphMap = ehConfirmacao
    ? "warning-outline"
    : ehErro
    ? "alert-circle-outline"
    : "checkmark";

  const labelConfirmar =
    textoBotaoConfirmar ??
    (ehConfirmacao ? "Excluir" : ehErro ? "Entendi" : "Continuar");

  const handleConfirmar = () => {
    if (carregando) return;
    if (onConfirmar) {
      onConfirmar();
    } else {
      onFechar();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => {
        if (!carregando) onFechar();
      }}
    >
      <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}>
        <Animated.View
          style={[styles.card, { transform: [{ scale: scaleAnim }] }]}
        >
          <Animated.View
            style={[
              styles.iconOuterRing,
              ehPerigo && styles.iconOuterRingDanger,
              { transform: [{ scale: iconScaleAnim }] },
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                ehPerigo && styles.iconCircleDanger,
              ]}
            >
              <Ionicons name={iconeNome} size={32} color="#FFFFFF" />
            </View>
          </Animated.View>

          <Text style={styles.titulo}>{titulo}</Text>
          <Text style={styles.mensagem}>{mensagem}</Text>

          {ehConfirmacao ? (
            <View style={styles.actionsRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.actionBtn, styles.cancelBtn]}
                onPress={onFechar}
                disabled={carregando}
              >
                <Text style={styles.cancelBtnText}>{textoBotaoCancelar}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.actionBtn, styles.dangerBtn]}
                onPress={handleConfirmar}
                disabled={carregando}
              >
                {carregando ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmBtnText}>{labelConfirmar}</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.singleBtn,
                ehErro ? styles.dangerBtn : styles.primaryBtn,
              ]}
              onPress={handleConfirmar}
            >
              <Text style={styles.confirmBtnText}>{labelConfirmar}</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(15, 23, 42, 0.5)",
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    card: {
      width: "100%",
      maxWidth: 360,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      paddingHorizontal: 24,
      paddingTop: 28,
      paddingBottom: 22,
      alignItems: "center",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.18,
      shadowRadius: 24,
      elevation: 12,
    },
    iconOuterRing: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: colors.primaryLight,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 18,
    },
    iconOuterRingDanger: {
      backgroundColor: colors.dangerLight,
    },
    iconCircle: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },
    iconCircleDanger: {
      backgroundColor: colors.danger,
    },
    titulo: {
      fontSize: fs(20),
      fontWeight: "700",
      color: colors.textPrimary,
      textAlign: "center",
      marginBottom: 8,
    },
    mensagem: {
      fontSize: fs(14),
      color: colors.textSecondary,
      textAlign: "center",
      lineHeight: fs(20),
      marginBottom: 22,
    },
    actionsRow: {
      flexDirection: "row",
      gap: 10,
      width: "100%",
    },
    actionBtn: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelBtn: {
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cancelBtnText: {
      fontSize: fs(14),
      fontWeight: "600",
      color: colors.textPrimary,
    },
    singleBtn: {
      width: "100%",
      paddingVertical: 13,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryBtn: {
      backgroundColor: colors.primary,
    },
    dangerBtn: {
      backgroundColor: colors.danger,
    },
    confirmBtnText: {
      fontSize: fs(15),
      fontWeight: "700",
      color: "#FFFFFF",
    },
  });
}
