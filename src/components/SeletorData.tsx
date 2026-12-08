// src/components/SeletorData.tsx
import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Modal,
  StyleProp,
  ViewStyle,
} from "react-native";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../estilos/cores";

type SeletorDataProps = {
  valor: string; // "YYYY-MM-DD" ou ""
  aoMudar: (novaDataIso: string) => void;
  placeholder?: string;
  temErro?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

const isoParaDateLocal = (iso?: string | null): Date => {
  if (!iso) return new Date();
  const limpa = iso.slice(0, 10);
  const [ano, mes, dia] = limpa.split("-").map(Number);
  if (!ano || !mes || !dia) return new Date();
  return new Date(ano, mes - 1, dia);
};

const dateLocalParaIso = (data: Date): string => {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
};

const formatarExibicao = (iso?: string | null, placeholder = "Selecionar data"): string => {
  if (!iso) return placeholder;
  const limpa = iso.slice(0, 10);
  const partes = limpa.split("-");
  if (partes.length !== 3) return limpa;
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
};

export function SeletorData({
  valor,
  aoMudar,
  placeholder = "Selecionar data",
  temErro = false,
  containerStyle,
}: SeletorDataProps): React.ReactElement {
  const [mostrarPicker, setMostrarPicker] = useState(false);
  const [dataTempIos, setDataTempIos] = useState<Date>(() =>
    isoParaDateLocal(valor)
  );

  const abrirPicker = () => {
    if (Platform.OS === "ios") {
      setDataTempIos(isoParaDateLocal(valor));
    }
    setMostrarPicker(true);
  };

  const aoSelecionar = (event: DateTimePickerEvent, dataSelecionada?: Date) => {
    if (Platform.OS === "ios") {
      if (dataSelecionada) {
        setDataTempIos(dataSelecionada);
      }
      return;
    }

    setMostrarPicker(false);
    if (event.type === "set" && dataSelecionada) {
      aoMudar(dateLocalParaIso(dataSelecionada));
    }
  };

  const confirmarIos = () => {
    aoMudar(dateLocalParaIso(dataTempIos));
    setMostrarPicker(false);
  };

  const valorIsoLimpo = valor ? valor.slice(0, 10) : "";

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={Platform.OS === "web" ? undefined : abrirPicker}
        style={[styles.campo, temErro && styles.campoErro]}
      >
        <Text style={[styles.texto, !valor && styles.placeholder]}>
          {formatarExibicao(valor, placeholder)}
        </Text>
        <Ionicons
          name="calendar-outline"
          size={20}
          color={COLORS.textSecondary}
        />

        {Platform.OS === "web" &&
          React.createElement("input", {
            type: "date",
            value: valorIsoLimpo,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
              aoMudar(e.target.value);
            },
            onClick: (e: React.MouseEvent<HTMLInputElement>) => {
              const input = e.currentTarget as HTMLInputElement & {
                showPicker?: () => void;
              };
              input.showPicker?.();
            },
            style: {
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: "100%",
              height: "100%",
              opacity: 0,
              cursor: "pointer",
            },
          })}
      </TouchableOpacity>

      {mostrarPicker && Platform.OS === "android" && (
        <DateTimePicker
          value={isoParaDateLocal(valor)}
          mode="date"
          display="default"
          onChange={aoSelecionar}
        />
      )}

      {mostrarPicker && Platform.OS === "ios" && (
        <Modal transparent animationType="fade" visible={mostrarPicker}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <DateTimePicker
                value={dataTempIos}
                mode="date"
                display="spinner"
                locale="pt-BR"
                onChange={aoSelecionar}
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.modalBtnCancel]}
                  onPress={() => setMostrarPicker(false)}
                >
                  <Text style={styles.modalBtnCancelText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.modalBtnConfirm]}
                  onPress={confirmarIos}
                >
                  <Text style={styles.modalBtnConfirmText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    marginBottom: 10,
  },
  campo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  campoErro: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight,
  },
  texto: {
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  placeholder: {
    color: COLORS.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 12,
  },
  modalBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modalBtnCancel: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalBtnConfirm: {
    backgroundColor: COLORS.primary,
  },
  modalBtnCancelText: {
    color: COLORS.textPrimary,
    fontWeight: "600",
  },
  modalBtnConfirmText: {
    color: "#FFF",
    fontWeight: "600",
  },
});