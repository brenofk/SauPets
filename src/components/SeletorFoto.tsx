// src/components/SeletorFoto.tsx
import React, { useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors } from "../estilos/cores";
import { useTheme } from "../contexts/ThemeContext";
import { TAMANHO_MAX_IMAGEM_BYTES } from "../utils/validacoes";

type SeletorFotoProps = {
  label?: string;
  imagemUri?: string | null;
  formato?: "circular" | "arredondado";
  onSelecionar: (asset: ImagePicker.ImagePickerAsset) => void;
  onRemover: () => void;
  disabled?: boolean;
};

export function SeletorFoto({
  label,
  imagemUri,
  formato = "arredondado",
  onSelecionar,
  onRemover,
  disabled = false,
}: SeletorFotoProps): React.ReactElement {
  const { colors, fontScale } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);
  const [erroTamanho, setErroTamanho] = React.useState<string | null>(null);

  const handleEscolherFoto = async () => {
    if (disabled) return;
    setErroTamanho(null);

    if (Platform.OS !== "web") {
      const permissao =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissao.granted) {
        return;
      }
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!resultado.canceled && resultado.assets && resultado.assets[0]) {
      const asset = resultado.assets[0];
      if (asset.fileSize && asset.fileSize > TAMANHO_MAX_IMAGEM_BYTES) {
        setErroTamanho("A imagem selecionada excede o limite de 5 MB.");
        return;
      }
      onSelecionar(asset);
    }
  };

  const borderRadius = formato === "circular" ? 36 : 14;
  const iconeVazio: keyof typeof Ionicons.glyphMap =
    formato === "circular" ? "person-outline" : "image-outline";

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={styles.row}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleEscolherFoto}
          disabled={disabled}
          style={[styles.previewBox, { borderRadius }]}
        >
          {imagemUri ? (
            <Image
              source={{ uri: imagemUri }}
              style={[styles.previewImage, { borderRadius }]}
            />
          ) : (
            <Ionicons
              name={iconeVazio}
              size={28}
              color={colors.textSecondary}
            />
          )}
        </TouchableOpacity>

        <View style={styles.actionsCol}>
          <View style={styles.buttonsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleEscolherFoto}
              disabled={disabled}
              style={[styles.uploadBtn, disabled && styles.disabledBtn]}
            >
              <Ionicons
                name="cloud-upload-outline"
                size={18}
                color={colors.primary}
              />
              <Text style={styles.uploadBtnText}>
                {imagemUri ? "Trocar foto" : "Adicionar foto"}
              </Text>
            </TouchableOpacity>

            {imagemUri ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onRemover}
                disabled={disabled}
                style={[styles.removeBtn, disabled && styles.disabledBtn]}
                accessibilityLabel="Remover foto"
              >
                <Ionicons
                  name="trash-outline"
                  size={18}
                  color={colors.danger}
                />
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={styles.helperText}>JPG, PNG ou WebP • máx. 5 MB</Text>
          {erroTamanho ? (
            <Text style={styles.errorText}>{erroTamanho}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);
  return StyleSheet.create({
    container: {
      marginBottom: 14,
    },
    label: {
      fontSize: fs(14),
      fontWeight: "600",
      color: colors.textPrimary,
      marginBottom: 8,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    previewBox: {
      width: 72,
      height: 72,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    previewImage: {
      width: 72,
      height: 72,
    },
    actionsCol: {
      flex: 1,
      gap: 6,
    },
    buttonsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    uploadBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.primaryLight,
      borderWidth: 1,
      borderColor: colors.primary,
      paddingHorizontal: 14,
      paddingVertical: 9,
      borderRadius: 10,
    },
    uploadBtnText: {
      fontSize: fs(13),
      fontWeight: "600",
      color: colors.primary,
    },
    removeBtn: {
      width: 38,
      height: 38,
      borderRadius: 10,
      backgroundColor: colors.dangerLight,
      alignItems: "center",
      justifyContent: "center",
    },
    disabledBtn: {
      opacity: 0.6,
    },
    helperText: {
      fontSize: fs(12),
      color: colors.textSecondary,
    },
    errorText: {
      fontSize: fs(12),
      color: colors.danger,
      fontWeight: "600",
    },
  });
}
