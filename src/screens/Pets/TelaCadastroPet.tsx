import React, { useState, useContext } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { AuthContext } from "../../contexts/AuthContext";
import { API_URL } from "../../config/config";
import { COLORS } from "../../estilos/cores";

const TelaCadastroPet = () => {
  const navigation = useNavigation();
  const { user } = useContext(AuthContext);

  // Campos do Pet
  const [nomePet, setNomePet] = useState("");
  const [tipoAnimal, setTipoAnimal] = useState("");
  const [sexo, setSexo] = useState(""); // opcional
  const [peso, setPeso] = useState(""); // opcional
  const [fotoUrl, setFotoUrl] = useState(""); // opcional

  // Estados de validação e carregamento
  const [erroNome, setErroNome] = useState(false);
  const [erroTipo, setErroTipo] = useState(false);
  const [loading, setLoading] = useState(false);

  const mostrarAlerta = (titulo: string, mensagem: string) => {
    if (Platform.OS === "web") {
      window.alert(`${titulo}\n\n${mensagem}`);
    } else {
      Alert.alert(titulo, mensagem);
    }
  };

  const handleCadastro = async () => {
    const nomeVazio = nomePet.trim() === "";
    const tipoVazio = tipoAnimal.trim() === "";

    setErroNome(nomeVazio);
    setErroTipo(tipoVazio);

    if (nomeVazio || tipoVazio) {
      mostrarAlerta(
        "Campos obrigatórios",
        "Por favor, preencha o nome e escolha o tipo do pet."
      );
      return;
    }

    if (!user) {
      mostrarAlerta("Erro", "Usuário não logado.");
      return;
    }

    const pesoFormatado = peso.trim().replace(",", ".");
    const pesoNumero = pesoFormatado ? parseFloat(pesoFormatado) : null;

    const novoPet = {
      nome: nomePet.trim(),
      tipo: tipoAnimal,
      sexo: sexo || null,
      peso: pesoNumero !== null && !isNaN(pesoNumero) ? pesoNumero : null,
      foto_url: fotoUrl.trim() || null,
      usuarioId: user.id,
    };

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/pets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(novoPet),
      });

      if (!response.ok) throw new Error("Erro ao cadastrar pet");

      mostrarAlerta("Sucesso", "Pet cadastrado com sucesso!");
      setNomePet("");
      setTipoAnimal("");
      setSexo("");
      setPeso("");
      setFotoUrl("");
      setErroNome(false);
      setErroTipo(false);

      navigation.goBack();
    } catch (error) {
      console.error(error);
      mostrarAlerta("Erro", "Não foi possível cadastrar o pet.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Novo Pet</Text>
            <Text style={styles.headerSubtitle}>
              Preencha os dados do seu companheiro
            </Text>
          </View>
        </View>

        {/* Formulário em Card */}
        <View style={styles.card}>
          {/* Nome */}
          <Text style={styles.label}>
            Nome do pet <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            placeholder="Ex: Hunter"
            placeholderTextColor={COLORS.textSecondary}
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
                    color={selected ? COLORS.primary : COLORS.textSecondary}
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

          {/* Sexo (Chips opcionais) */}
<Text style={styles.label}>
  Sexo <Text style={styles.optional}>(opcional)</Text>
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
                  ]}
                  onPress={() => setSexo(selected ? "" : item.value)}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color={selected ? COLORS.primary : COLORS.textSecondary}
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
            Peso (kg) <Text style={styles.optional}>(opcional)</Text>
          </Text>
          <TextInput
            placeholder="Ex: 5.2"
            placeholderTextColor={COLORS.textSecondary}
            style={styles.input}
            keyboardType="decimal-pad"
            value={peso}
            onChangeText={setPeso}
          />

          {/* URL da foto */}
          <Text style={styles.label}>
            URL da foto <Text style={styles.optional}>(opcional)</Text>
          </Text>
          <TextInput
            placeholder="Ex: https://..."
            placeholderTextColor={COLORS.textSecondary}
            style={styles.input}
            autoCapitalize="none"
            value={fotoUrl}
            onChangeText={setFotoUrl}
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
                <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" />
                <Text style={styles.primaryButtonText}>Cadastrar Pet</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default TelaCadastroPet;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 20,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  required: {
    color: COLORS.danger,
  },
  optional: {
    fontWeight: "400",
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  input: {
    width: "100%",
    backgroundColor: COLORS.bg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 18,
  },
  inputError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight,
  },
  optionsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 18,
  },
  optionChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  optionChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  optionChipError: {
    borderColor: COLORS.danger,
  },
  optionChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  optionChipTextSelected: {
    color: COLORS.primary,
  },
  primaryButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 6,
  },
  primaryButtonText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 15,
  },
});