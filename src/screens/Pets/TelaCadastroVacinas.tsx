import React, { useState, useEffect, useContext } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { StackNavigationProp } from "@react-navigation/stack";
import { RouteProp } from "@react-navigation/native";
import { RootStackParamList } from "../../../types";
import { AuthContext } from "../../contexts/AuthContext";
import { API_URL } from "../../config/config";
import { COLORS } from "../../estilos/cores";
import { SeletorData } from "../../components/SeletorData";
import ModalFeedback, { TipoFeedback } from "../../components/ModalFeedback";

type VacinasScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  "TelaCadastroVacinas"
>;

type Props = {
  navigation: VacinasScreenNavigationProp;
  route?: RouteProp<RootStackParamList, "TelaCadastroVacinas">;
};

type PetItem = {
  id: number;
  nome: string;
  tipo?: string;
};

export default function TelaCadastroVacinas({ navigation, route }: Props) {
  const handleVoltar = () => {
    if (route?.params?.abrirMenuAoVoltar) {
      navigation.navigate("Dashboard", { abrirMenuAoVoltar: true });
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("Dashboard");
    }
  };
  const { user, authFetch } = useContext(AuthContext);
  const [pets, setPets] = useState<PetItem[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string>("");
  const [vacina, setVacina] = useState("");
  const [dataAplicacao, setDataAplicacao] = useState("");
  const [dataReforco, setDataReforco] = useState("");
  const [veterinario, setVeterinario] = useState("");
  const [loading, setLoading] = useState(false);
  const [carregandoPets, setCarregandoPets] = useState(true);
  const [erros, setErros] = useState<{
    pet?: string;
    vacina?: string;
    data?: string;
  }>({});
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

  // Buscar pets do usuário logado
  useEffect(() => {
    const fetchPets = async () => {
      if (!user) {
        setCarregandoPets(false);
        return;
      }

      try {
        const response = await authFetch(`${API_URL}/pets/${user.id}`);
        if (response.status === 401 || response.status === 403) return;
        const data = await response.json();
        setPets(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Erro ao buscar pets:", error);
        mostrarFeedback("erro", "Erro", "Não foi possível carregar os pets.");
      } finally {
        setCarregandoPets(false);
      }
    };

    fetchPets();
  }, [user, authFetch]);

  const limparErro = (campo: "pet" | "vacina" | "data") => {
    if (erros[campo]) {
      setErros((prev) => ({ ...prev, [campo]: undefined }));
    }
  };

  // Função para salvar vacina
  const handleSalvar = async () => {
    const novosErros: { pet?: string; vacina?: string; data?: string } = {};

    if (!selectedPetId) novosErros.pet = "Selecione um pet.";
    if (!vacina.trim()) novosErros.vacina = "Informe o nome da vacina.";
    if (!dataAplicacao.trim()) novosErros.data = "Informe a data de aplicação.";

    setErros(novosErros);

    if (Object.keys(novosErros).length > 0) {
      return;
    }

    setLoading(true);

    try {
      const novaVacina = {
        pet_id: Number(selectedPetId),
        nome_vacina: vacina.trim(),
        data_aplicacao: dataAplicacao.trim() || null,
        data_reforco: dataReforco.trim() || null,
        veterinario: veterinario.trim() || null,
      };

      const response = await authFetch(`${API_URL}/vacinas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(novaVacina),
      });

      if (response.status === 401 || response.status === 403) return;

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || "Erro ao cadastrar vacina");
      }

      setSelectedPetId("");
      setVacina("");
      setDataAplicacao("");
      setDataReforco("");
      setVeterinario("");
      setErros({});

      mostrarFeedback(
        "sucesso",
        "Sucesso!",
        "Vacina criada com sucesso!",
        true
      );
    } catch (error) {
      console.error("Erro ao salvar vacina:", error);
      mostrarFeedback(
        "erro",
        "Erro",
        "Não foi possível cadastrar a vacina. Verifique a conexão com o servidor."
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
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleVoltar}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Nova Vacina</Text>
            <Text style={styles.headerSubtitle}>
              Registre a aplicação e o reforço do pet
            </Text>
          </View>
        </View>

        {/* Formulário em Card */}
        <View style={styles.card}>
          {carregandoPets ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Carregando seus pets...</Text>
            </View>
          ) : (
            <>
              {/* Pet */}
              <Text style={styles.label}>
                Selecione o pet <Text style={styles.required}>*</Text>
              </Text>

              {pets.length > 0 && pets.length <= 4 && (
                <View style={styles.chipsWrap}>
                  {pets.map((pet) => {
                    const selected = selectedPetId === pet.id.toString();
                    return (
                      <TouchableOpacity
                        key={pet.id}
                        style={[
                          styles.petChip,
                          selected && styles.petChipSelected,
                          erros.pet && !selected && styles.petChipError,
                        ]}
                        onPress={() => {
                          setSelectedPetId(selected ? "" : pet.id.toString());
                          limparErro("pet");
                        }}
                      >
                        <Ionicons
                          name="paw-outline"
                          size={16}
                          color={selected ? COLORS.primary : COLORS.textSecondary}
                        />
                        <Text
                          style={[
                            styles.petChipText,
                            selected && styles.petChipTextSelected,
                          ]}
                        >
                          {pet.nome}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              <View
                style={[
                  styles.pickerWrapper,
                  erros.pet && styles.inputError,
                ]}
              >
                <Picker
                  selectedValue={selectedPetId}
                  onValueChange={(itemValue) => {
                    setSelectedPetId(itemValue);
                    limparErro("pet");
                  }}
                  style={styles.picker}
                >
                  <Picker.Item label="Selecione na lista..." value="" />
                  {pets.map((pet) => (
                    <Picker.Item
                      key={pet.id}
                      label={pet.nome}
                      value={pet.id.toString()}
                    />
                  ))}
                </Picker>
              </View>
              {erros.pet && <Text style={styles.erroTexto}>{erros.pet}</Text>}

              {/* Nome da Vacina */}
              <Text style={styles.label}>
                Nome da vacina <Text style={styles.required}>*</Text>
              </Text>
              <TextInput
                placeholder="Ex: Antirrábica"
                placeholderTextColor={COLORS.textSecondary}
                style={[styles.input, erros.vacina && styles.inputError]}
                value={vacina}
                onChangeText={(text) => {
                  setVacina(text);
                  limparErro("vacina");
                }}
              />
              {erros.vacina && (
                <Text style={styles.erroTexto}>{erros.vacina}</Text>
              )}

              {/* Data de Aplicação */}
              <Text style={styles.label}>
                Data de aplicação <Text style={styles.required}>*</Text>
              </Text>
              <SeletorData
                valor={dataAplicacao}
                aoMudar={(novaData) => {
                  setDataAplicacao(novaData);
                  limparErro("data");
                }}
                placeholder="Selecionar data"
                temErro={Boolean(erros.data)}
                containerStyle={{ marginBottom: 14 }}
              />
              {erros.data && <Text style={styles.erroTexto}>{erros.data}</Text>}

              {/* Data de Reforço */}
              <Text style={styles.label}>
                Data de reforço <Text style={styles.optional}>(opcional)</Text>
              </Text>
              <SeletorData
                valor={dataReforco}
                aoMudar={setDataReforco}
                placeholder="Selecionar data"
                containerStyle={{ marginBottom: 14 }}
              />

              {/* Veterinário */}
              <Text style={styles.label}>
                Veterinário <Text style={styles.optional}>(opcional)</Text>
              </Text>
              <TextInput
                placeholder="Ex: Dr. Carlos"
                placeholderTextColor={COLORS.textSecondary}
                style={styles.input}
                value={veterinario}
                onChangeText={setVeterinario}
              />

              {/* Botão Principal */}
              <TouchableOpacity
                style={[styles.primaryButton, loading && { opacity: 0.7 }]}
                onPress={handleSalvar}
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
                    <Text style={styles.primaryButtonText}>Salvar Vacina</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>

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
}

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
  loadingBox: {
    paddingVertical: 32,
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 14,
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
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  petChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  petChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  petChipError: {
    borderColor: COLORS.danger,
  },
  petChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  petChipTextSelected: {
    color: COLORS.primary,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    marginBottom: 14,
    backgroundColor: COLORS.bg,
    overflow: "hidden",
  },
  picker: {
    height: Platform.OS === "ios" ? 150 : 50,
    width: "100%",
    color: COLORS.textPrimary,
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
    marginBottom: 14,
  },
  inputError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight,
  },
  erroTexto: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: -8,
    marginBottom: 12,
    fontWeight: "500",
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