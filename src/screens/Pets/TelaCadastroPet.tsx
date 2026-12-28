// src/screens/Pets/TelaCadastroPet.tsx
import React, { useState, useContext, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../routes/AppRoutes";
import { AuthContext } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { API_URL } from "../../config/config";
import { ThemeColors } from "../../estilos/cores";
import ModalFeedback, { TipoFeedback } from "../../components/ModalFeedback";
import { SeletorFoto } from "../../components/SeletorFoto";
import { fazerUploadFoto } from "../../utils/uploadFoto";
import { filtrarPesoDecimal } from "../../utils/formatadores";
import { LayoutPrincipal } from "../../components/LayoutPrincipal";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type CadastroPetRouteProp = RouteProp<RootStackParamList, "TelaCadastroPet">;

const TelaCadastroPet = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<CadastroPetRouteProp>();
  const { user, authFetch } = useContext(AuthContext);
  const { colors, fontScale } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);

  const handleVoltar = (isDesktop: boolean) => {
    if (route.params?.abrirMenuAoVoltar && !isDesktop) {
      navigation.navigate("Dashboard", { abrirMenuAoVoltar: true });
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("Dashboard");
    }
  };

  // Campos do Pet
  const [nomePet, setNomePet] = useState("");
  const [tipoAnimal, setTipoAnimal] = useState("");
  const [sexo, setSexo] = useState("");
  const [peso, setPeso] = useState(""); // opcional
  const [imagemSelecionada, setImagemSelecionada] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  // Estados de validação e carregamento
  const [erroNome, setErroNome] = useState(false);
  const [erroTipo, setErroTipo] = useState(false);
  const [erroSexo, setErroSexo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    tipo: TipoFeedback;
    titulo: string;
    mensagem: string;
    voltarAoFechar?: boolean;
  }>({
    visible: false,
    tipo: "sucesso",
    titulo: "",
    mensagem: "",
  });

  const mostrarFeedback = (
    tipo: TipoFeedback,
    titulo: string,
    mensagem: string,
    voltarAoFechar = false
  ) => {
    setFeedback({ visible: true, tipo, titulo, mensagem, voltarAoFechar });
  };

  const handleCadastro = async () => {
    const nomeVazio = nomePet.trim() === "";
    const tipoVazio = tipoAnimal.trim() === "";
    const sexoVazio = sexo.trim() === "";

    setErroNome(nomeVazio);
    setErroTipo(tipoVazio);
    setErroSexo(sexoVazio);

    if (nomeVazio || tipoVazio || sexoVazio) {
      mostrarFeedback(
        "erro",
        "Campos obrigatórios",
        "Por favor, preencha o nome, o tipo do animal e o sexo do pet."
      );
      return;
    }

    if (!user) {
      mostrarFeedback("erro", "Erro", "Usuário não logado.");
      return;
    }

    const pesoNormalizado = peso.trim().replace(",", ".");
    if (pesoNormalizado !== "") {
      const pesoNum = Number(pesoNormalizado);
      if (Number.isNaN(pesoNum) || pesoNum < 0) {
        mostrarFeedback(
          "erro",
          "Peso inválido",
          "Informe um peso válido (ex: 4,5 ou 4.5)."
        );
        return;
      }
    }

    try {
      setLoading(true);
      const urlFinal = imagemSelecionada
        ? await fazerUploadFoto(imagemSelecionada, authFetch)
        : null;

      const novoPet = {
        nome: nomePet.trim(),
        tipo: tipoAnimal,
        sexo,
        peso: pesoNormalizado !== "" ? Number(pesoNormalizado) : null,
        foto_url: urlFinal,
        usuarioId: user.id,
      };

      const response = await authFetch(`${API_URL}/pets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(novoPet),
      });

      if (response.status === 401 || response.status === 403) return;

      if (!response.ok) throw new Error("Erro ao cadastrar pet");

      setNomePet("");
      setTipoAnimal("");
      setSexo("");
      setPeso("");
      setImagemSelecionada(null);
      setErroNome(false);
      setErroTipo(false);
      setErroSexo(false);

      mostrarFeedback(
        "sucesso",
        "Sucesso!",
        "Pet cadastrado com sucesso!",
        true
      );
    } catch (error: any) {
      console.error(error);
      mostrarFeedback(
        "erro",
        "Erro",
        error?.message || "Não foi possível cadastrar o pet."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <LayoutPrincipal
        telaAtiva="pet"
        abrirMenuAoVoltar={route.params?.abrirMenuAoVoltar}
        onLimparAbrirMenu={() =>
          navigation.setParams({ abrirMenuAoVoltar: undefined })
        }
        renderHeader={({ isDesktop, openMenu }) => (
          <View style={styles.header}>
            {!isDesktop && (
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => handleVoltar(isDesktop)}
              >
                <Ionicons
                  name="arrow-back"
                  size={22}
                  color={colors.textPrimary}
                />
              </TouchableOpacity>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Novo Pet</Text>
              <Text style={styles.headerSubtitle}>
                Preencha os dados do seu companheiro
              </Text>
            </View>
            {!isDesktop && (
              <TouchableOpacity style={styles.iconButton} onPress={openMenu}>
                <Ionicons
                  name="menu-outline"
                  size={26}
                  color={colors.textPrimary}
                />
              </TouchableOpacity>
            )}
          </View>
        )}
      >
        {/* Formulário em Card */}
        <View style={styles.card}>
          {/* Nome */}
          <Text style={styles.label}>
            Nome do pet <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            placeholder="Ex: Hunter"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, erroNome && styles.inputError]}
            value={nomePet}
            onChangeText={(text) => {
              setNomePet(text);
              if (erroNome) setErroNome(false);
            }}
          />

          {/* Tipo de animal (Chips) */}
          <Text style={styles.label}>
            Tipo de animal <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.optionsRow}>
            {[
              { label: "Cachorro", value: "Cachorro", icon: "paw-outline" },
              { label: "Gato", value: "Gato", icon: "logo-octocat" },
            ].map((item) => {
              const selected = tipoAnimal === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  style={[
                    styles.optionChip,
                    selected && styles.optionChipSelected,
                    erroTipo && !selected && styles.optionChipError,
                  ]}
                  onPress={() => {
                    setTipoAnimal(item.value);
                    if (erroTipo) setErroTipo(false);
                  }}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color={selected ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.optionChipText,
                      selected && styles.optionChipTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Sexo */}
          <Text style={styles.label}>
            Sexo <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.optionsRow}>
            {[
              { label: "Macho", value: "M", icon: "male-outline" },
              { label: "Fêmea", value: "F", icon: "female-outline" },
            ].map((item) => {
              const selected = sexo === item.value;
              return (
                <TouchableOpacity
                  key={item.value}
                  style={[
                    styles.optionChip,
                    selected && styles.optionChipSelected,
                    erroSexo && !selected && styles.optionChipError,
                  ]}
                  onPress={() => {
                    setSexo(item.value);
                    if (erroSexo) setErroSexo(false);
                  }}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color={selected ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.optionChipText,
                      selected && styles.optionChipTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Peso */}
          <Text style={styles.label}>
            Peso (kg){" "}
            <Text style={styles.optional}>
              (opcional — use vírgula ou ponto)
            </Text>
          </Text>
          <TextInput
            placeholder="Ex: 4,5"
            placeholderTextColor={colors.textSecondary}
            style={styles.input}
            keyboardType="decimal-pad"
            value={peso}
            onChangeText={(texto) => setPeso(filtrarPesoDecimal(texto))}
          />

          {/* Foto do pet */}
          <SeletorFoto
            label="Foto do pet"
            imagemUri={imagemSelecionada?.uri ?? null}
            formato="arredondado"
            onSelecionar={setImagemSelecionada}
            onRemover={() => setImagemSelecionada(null)}
            disabled={loading}
          />

          {/* Botão Principal */}
          <TouchableOpacity
            style={[styles.primaryButton, loading && { opacity: 0.7 }]}
            onPress={handleCadastro}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color="#FFF"
                />
                <Text style={styles.primaryButtonText}>Cadastrar Pet</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </LayoutPrincipal>

      <ModalFeedback
        visible={feedback.visible}
        tipo={feedback.tipo}
        titulo={feedback.titulo}
        mensagem={feedback.mensagem}
        onFechar={() => {
          const deveVoltar = feedback.voltarAoFechar;
          setFeedback((prev) => ({ ...prev, visible: false }));
          if (deveVoltar) {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate("Dashboard");
            }
          }
        }}
      />
    </KeyboardAvoidingView>
  );
};

export default TelaCadastroPet;

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.bg,
    },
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
    headerTitle: {
      fontSize: fs(20),
      fontWeight: "700",
      color: colors.textPrimary,
    },
    headerSubtitle: {
      fontSize: fs(13),
      color: colors.textSecondary,
      marginTop: 2,
    },
    card: {
      width: "100%",
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
      elevation: 2,
    },
    label: {
      fontSize: fs(14),
      fontWeight: "600",
      color: colors.textPrimary,
      marginBottom: 8,
    },
    required: {
      color: colors.danger,
    },
    optional: {
      fontWeight: "400",
      color: colors.textSecondary,
      fontSize: fs(12),
    },
    input: {
      width: "100%",
      backgroundColor: colors.bg,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      fontSize: fs(15),
      color: colors.textPrimary,
      marginBottom: 18,
    },
    inputError: {
      borderColor: colors.danger,
      backgroundColor: colors.dangerLight,
    },
    optionsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
      marginBottom: 18,
    },
    optionChip: {
      flex: 1,
      minWidth: 120,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 10,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.bg,
    },
    optionChipSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    optionChipError: {
      borderColor: colors.danger,
    },
    optionChipText: {
      fontSize: fs(14),
      fontWeight: "600",
      color: colors.textSecondary,
    },
    optionChipTextSelected: {
      color: colors.primary,
    },
    primaryButton: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.primary,
      paddingVertical: 14,
      borderRadius: 12,
      marginTop: 6,
    },
    primaryButtonText: {
      color: "#FFFFFF",
      fontWeight: "600",
      fontSize: fs(15),
    },
  });
}