import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../contexts/ThemeContext";
import { ThemeColors } from "../../estilos/cores";
import { SeletorFoto } from "../SeletorFoto";

type ModalEditarPetProps = {
  visible: boolean;
  salvandoPet: boolean;
  editedNome: string;
  editedTipo: string;
  editedSexo: string;
  editedPeso: string;
  editedFotoUrlAtual: string | null;
  editedImagem: ImagePicker.ImagePickerAsset | null;
  editedFotoRemovida: boolean;
  erroEditarPet: string | null;
  campoErroEditarPet: "nome" | "peso" | null;
  onChangeNome: (texto: string) => void;
  onChangeTipo: (tipo: string) => void;
  onChangeSexo: (sexo: string) => void;
  onChangePeso: (peso: string) => void;
  onSelecionarFoto: (asset: ImagePicker.ImagePickerAsset) => void;
  onRemoverFoto: () => void;
  onSalvar: () => void;
  onFechar: () => void;
};

export function ModalEditarPet({
  visible,
  salvandoPet,
  editedNome,
  editedTipo,
  editedSexo,
  editedPeso,
  editedFotoUrlAtual,
  editedImagem,
  editedFotoRemovida,
  erroEditarPet,
  campoErroEditarPet,
  onChangeNome,
  onChangeTipo,
  onChangeSexo,
  onChangePeso,
  onSelecionarFoto,
  onRemoverFoto,
  onSalvar,
  onFechar,
}: ModalEditarPetProps) {
  const { colors, fontScale } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, fontScale),
    [colors, fontScale]
  );
  const [petInputFocus, setPetInputFocus] = useState<"nome" | "peso" | null>(
    null
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!salvandoPet) onFechar();
      }}
    >
      <Pressable
        style={styles.overlay}
        onPress={() => {
          if (!salvandoPet) onFechar();
        }}
      >
        <Pressable
          style={styles.petModalCard}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Cabeçalho */}
          <View style={styles.petModalHeader}>
            <View style={styles.petModalHeaderLeft}>
              <View style={styles.petModalBadge}>
                <Ionicons
                  name="paw-outline"
                  size={22}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.petModalTitle}>Editar Pet</Text>
                <Text style={styles.petModalSubtitle}>
                  Atualize as informações do seu pet
                </Text>
              </View>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onFechar}
              style={styles.petModalCloseBtn}
              disabled={salvandoPet}
            >
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.petModalDivider} />

          {/* Nome do pet */}
          <Text style={styles.petFieldLabel}>Nome do pet</Text>
          <TextInput
            placeholder="Ex: Rex"
            placeholderTextColor={colors.textSecondary}
            value={editedNome}
            onChangeText={onChangeNome}
            onFocus={() => setPetInputFocus("nome")}
            onBlur={() => setPetInputFocus(null)}
            style={[
              styles.petTextInput,
              petInputFocus === "nome" && styles.petInputFocused,
              campoErroEditarPet === "nome" && styles.petInputError,
              Platform.OS === "web" &&
                ({ outlineStyle: "none" } as Record<string, unknown>),
            ]}
          />

          {/* Espécie */}
          <Text style={styles.petFieldLabel}>Espécie</Text>
          <View style={styles.segmentedRow}>
            {[
              {
                label: "Cachorro",
                value: "Cachorro",
                icon: "paw-outline" as const,
              },
              { label: "Gato", value: "Gato", icon: "logo-octocat" as const },
            ].map((item) => {
              const selecionado = editedTipo === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  activeOpacity={0.8}
                  onPress={() => onChangeTipo(item.value)}
                  style={[
                    styles.segmentedBtn,
                    selecionado && styles.segmentedBtnSelected,
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={18}
                    color={selecionado ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.segmentedText,
                      selecionado && styles.segmentedTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Sexo */}
          <Text style={styles.petFieldLabel}>Sexo</Text>
          <View style={styles.segmentedRow}>
            {[
              { label: "Macho", value: "M", icon: "male-outline" as const },
              { label: "Fêmea", value: "F", icon: "female-outline" as const },
            ].map((item) => {
              const selecionado = editedSexo === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  activeOpacity={0.8}
                  onPress={() => onChangeSexo(item.value)}
                  style={[
                    styles.segmentedBtn,
                    selecionado && styles.segmentedBtnSelected,
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={18}
                    color={selecionado ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.segmentedText,
                      selecionado && styles.segmentedTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Peso */}
          <View style={styles.petFieldHeader}>
            <Text style={[styles.petFieldLabel, { marginBottom: 0 }]}>
              Peso
            </Text>
            <Text style={styles.petFieldHint}>
              Use vírgula ou ponto para decimais
            </Text>
          </View>
          <View
            style={[
              styles.pesoWrapper,
              petInputFocus === "peso" && styles.petInputFocused,
              campoErroEditarPet === "peso" && styles.petInputError,
            ]}
          >
            <TextInput
              placeholder="Ex: 4,5"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              value={editedPeso}
              onChangeText={onChangePeso}
              onFocus={() => setPetInputFocus("peso")}
              onBlur={() => setPetInputFocus(null)}
              style={[
                styles.pesoInput,
                Platform.OS === "web" &&
                  ({ outlineStyle: "none" } as Record<string, unknown>),
              ]}
            />
            <Text style={styles.pesoSuffix}>kg</Text>
          </View>

          {/* Foto do pet */}
          <SeletorFoto
            label="Foto do pet"
            imagemUri={
              editedImagem?.uri ??
              (editedFotoRemovida ? null : editedFotoUrlAtual)
            }
            formato="arredondado"
            onSelecionar={onSelecionarFoto}
            onRemover={onRemoverFoto}
            disabled={salvandoPet}
          />

          {erroEditarPet && (
            <Text style={styles.modalInlineError}>{erroEditarPet}</Text>
          )}

          {/* Ações */}
          <View style={styles.petModalActions}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.petActionBtn, styles.petCancelBtn]}
              onPress={onFechar}
              disabled={salvandoPet}
            >
              <Text style={styles.petCancelText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.petActionBtn,
                styles.petSaveBtn,
                salvandoPet && { opacity: 0.7 },
              ]}
              onPress={onSalvar}
              disabled={salvandoPet}
            >
              {salvandoPet ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                  <Text style={styles.petSaveText}>Salvar</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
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
    petModalCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 22,
      borderRadius: 20,
      width: "92%",
      maxWidth: 420,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.16,
      shadowRadius: 20,
      elevation: 10,
    },
    petModalHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    petModalHeaderLeft: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    petModalBadge: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },
    petModalTitle: {
      fontSize: fs(18),
      fontWeight: "700",
      color: colors.textPrimary,
    },
    petModalSubtitle: {
      fontSize: fs(13),
      color: colors.textSecondary,
      marginTop: 2,
    },
    petModalCloseBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    petModalDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 14,
    },
    petFieldLabel: {
      fontSize: fs(13),
      fontWeight: "600",
      color: colors.textPrimary,
      marginBottom: 6,
    },
    petFieldHeader: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: 8,
      marginBottom: 6,
    },
    petFieldHint: {
      fontSize: fs(11),
      color: colors.textSecondary,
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
    petTextInput: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 11,
      fontSize: fs(15),
      marginBottom: 14,
      backgroundColor: colors.bg,
      color: colors.textPrimary,
    },
    petInputFocused: {
      borderColor: colors.primary,
      backgroundColor: colors.surface,
    },
    segmentedRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
      marginBottom: 14,
    },
    segmentedBtn: {
      flex: 1,
      minWidth: 110,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingVertical: 11,
      paddingHorizontal: 8,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.bg,
    },
    segmentedBtnSelected: {
      backgroundColor: colors.primaryLight,
      borderColor: colors.primary,
    },
    segmentedText: {
      fontSize: fs(14),
      fontWeight: "600",
      color: colors.textSecondary,
    },
    segmentedTextSelected: {
      color: colors.primary,
      fontWeight: "700",
    },
    pesoWrapper: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.bg,
      paddingHorizontal: 14,
      marginBottom: 18,
    },
    pesoInput: {
      flex: 1,
      paddingVertical: 11,
      fontSize: fs(15),
      color: colors.textPrimary,
    },
    pesoSuffix: {
      fontSize: fs(14),
      fontWeight: "600",
      color: colors.textSecondary,
      marginLeft: 8,
    },
    petModalActions: {
      flexDirection: "row",
      gap: 10,
      marginTop: 4,
    },
    petActionBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 12,
      borderRadius: 12,
    },
    petCancelBtn: {
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    petSaveBtn: {
      backgroundColor: colors.primary,
    },
    petCancelText: {
      fontSize: fs(14),
      fontWeight: "600",
      color: colors.textPrimary,
    },
    petSaveText: {
      fontSize: fs(14),
      fontWeight: "700",
      color: "#FFFFFF",
    },
  });
}
