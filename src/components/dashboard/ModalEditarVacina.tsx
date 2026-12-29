import React, { useMemo } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../contexts/ThemeContext";
import { ThemeColors } from "../../estilos/cores";
import { SeletorData } from "../SeletorData";

type ModalEditarVacinaProps = {
  visible: boolean;
  editedNomeVacina: string;
  editedDataAplicacao: string;
  editedDataReforco: string;
  editedVeterinario: string;
  erroEditarVacina: string | null;
  campoErroEditarVacina: "nome" | "dataAplicacao" | "dataReforco" | null;
  onChangeNomeVacina: (texto: string) => void;
  onChangeDataAplicacao: (novaData: string) => void;
  onChangeDataReforco: (novaData: string) => void;
  onChangeVeterinario: (texto: string) => void;
  onSalvar: () => void;
  onFechar: () => void;
};

export function ModalEditarVacina({
  visible,
  editedNomeVacina,
  editedDataAplicacao,
  editedDataReforco,
  editedVeterinario,
  erroEditarVacina,
  campoErroEditarVacina,
  onChangeNomeVacina,
  onChangeDataAplicacao,
  onChangeDataReforco,
  onChangeVeterinario,
  onSalvar,
  onFechar,
}: ModalEditarVacinaProps) {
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
      onRequestClose={onFechar}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Editar Vacina</Text>

          <TextInput
            placeholder="Nome da Vacina"
            placeholderTextColor={colors.textSecondary}
            value={editedNomeVacina}
            onChangeText={onChangeNomeVacina}
            style={[
              styles.input,
              campoErroEditarVacina === "nome" && styles.petInputError,
            ]}
          />

          <SeletorData
            valor={editedDataAplicacao}
            aoMudar={onChangeDataAplicacao}
            placeholder="Data Aplicação"
            temErro={campoErroEditarVacina === "dataAplicacao"}
          />

          <SeletorData
            valor={editedDataReforco}
            aoMudar={onChangeDataReforco}
            placeholder="Data Reforço"
            temErro={campoErroEditarVacina === "dataReforco"}
          />

          <TextInput
            placeholder="Veterinário"
            placeholderTextColor={colors.textSecondary}
            value={editedVeterinario}
            onChangeText={onChangeVeterinario}
            style={styles.input}
          />

          {erroEditarVacina && (
            <Text style={styles.modalInlineError}>{erroEditarVacina}</Text>
          )}

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalCancelButton]}
              onPress={onFechar}
            >
              <Text style={styles.modalCancelText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalButton, styles.modalPrimaryButton]}
              onPress={onSalvar}
            >
              <Text style={styles.modalButtonText}>Salvar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
    modalCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      borderRadius: 16,
      width: "90%",
      maxWidth: 400,
    },
    modalTitle: {
      fontSize: fs(18),
      fontWeight: "700",
      color: colors.textPrimary,
      marginBottom: 12,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      padding: 12,
      marginBottom: 10,
      backgroundColor: colors.bg,
      color: colors.textPrimary,
    },
    petInputError: {
      borderColor: colors.danger,
      backgroundColor: colors.dangerLight,
    },
    modalInlineError: {
      fontSize: fs(13),
      color: colors.danger,
      fontWeight: "600",
      marginTop: 2,
      marginBottom: 10,
      textAlign: "center",
    },
    modalButtons: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 10,
      marginTop: 12,
    },
    modalButton: {
      paddingVertical: 10,
      paddingHorizontal: 18,
      borderRadius: 10,
    },
    modalPrimaryButton: {
      backgroundColor: colors.primary,
    },
    modalCancelButton: {
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalButtonText: {
      color: "#FFFFFF",
      fontWeight: "600",
    },
    modalCancelText: {
      color: colors.textPrimary,
      fontWeight: "600",
    },
  });
}
