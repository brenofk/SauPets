// src/screens/Pets/TelaCadastroVacinas.tsx
import React, { useState, useContext, useCallback, useMemo } from "react";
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
  Modal,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RouteProp, useFocusEffect } from "@react-navigation/native";
import { RootStackParamList } from "../../routes/AppRoutes";
import { AuthContext } from "../../contexts/AuthContext";
import { API_URL } from "../../config/config";
import { COLORS } from "../../estilos/cores";
import { SeletorData } from "../../components/SeletorData";
import ModalFeedback, { TipoFeedback } from "../../components/ModalFeedback";
import { LayoutPrincipal } from "../../components/LayoutPrincipal";
import { validarOrdemDatasVacina } from "../../utils/validacoes";
import { agendarLembretesVacina } from "../../services/notificacoes";

type VacinasScreenNavigationProp = NativeStackNavigationProp<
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

const OPCOES_LEMBRETE = [
  { label: "No dia", dias: 0 },
  { label: "1 dia antes", dias: 1 },
  { label: "3 dias antes", dias: 3 },
  { label: "7 dias antes", dias: 7 },
];

export default function TelaCadastroVacinas({ navigation, route }: Props) {
  const handleVoltar = (isDesktop: boolean) => {
    if (route?.params?.abrirMenuAoVoltar && !isDesktop) {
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
  const [diasAntecedencia, setDiasAntecedencia] = useState<number>(3);
  const [veterinario, setVeterinario] = useState("");
  const [loading, setLoading] = useState(false);
  const [carregandoPets, setCarregandoPets] = useState(true);
  const [petModalVisible, setPetModalVisible] = useState(false);
  const [buscaPet, setBuscaPet] = useState("");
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

  const fetchPets = useCallback(async () => {
    if (!user) {
      setCarregandoPets(false);
      return;
    }

    try {
      setCarregandoPets(true);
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
  }, [user, authFetch]);

  useFocusEffect(
    useCallback(() => {
      fetchPets();
    }, [fetchPets])
  );

  const iconeEspecie = (tipo?: string): keyof typeof Ionicons.glyphMap =>
    tipo === "Gato" ? "logo-octocat" : "paw-outline";

  const petSelecionado = useMemo(
    () => pets.find((p) => p.id.toString() === selectedPetId) ?? null,
    [pets, selectedPetId]
  );

  const petsFiltrados = useMemo(() => {
    const termo = buscaPet.trim().toLowerCase();
    if (!termo) return pets;
    return pets.filter((p) => p.nome.toLowerCase().includes(termo));
  }, [pets, buscaPet]);

  const limparErro = (campo: "pet" | "vacina" | "data") => {
    if (erros[campo]) {
      setErros((prev) => ({ ...prev, [campo]: undefined }));
    }
  };

  const handleSalvar = async () => {
    const novosErros: { pet?: string; vacina?: string; data?: string } = {};

    if (!selectedPetId) novosErros.pet = "Selecione um pet.";
    if (!vacina.trim()) novosErros.vacina = "Informe o nome da vacina.";
    if (!dataAplicacao.trim()) novosErros.data = "Informe a data de aplicação.";

    if (
      dataAplicacao.trim() &&
      dataReforco.trim() &&
      !validarOrdemDatasVacina(dataAplicacao, dataReforco)
    ) {
      mostrarFeedback(
        "erro",
        "Datas inválidas",
        "A data de reforço não pode ser anterior à data de aplicação."
      );
      return;
    }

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

      if (data?.id && novaVacina.data_reforco) {
        await agendarLembretesVacina({
          vacinaId: data.id,
          nomeVacina: novaVacina.nome_vacina,
          nomePet: petSelecionado?.nome || "seu pet",
          dataReforco: novaVacina.data_reforco,
          diasAntecedencia,
        });
      }

      setSelectedPetId("");
      setVacina("");
      setDataAplicacao("");
      setDataReforco("");
      setDiasAntecedencia(3);
      setVeterinario("");
      setErros({});

      mostrarFeedback(
        "sucesso",
        "Sucesso!",
        novaVacina.data_reforco
          ? "Vacina cadastrada e lembrete agendado com sucesso!"
          : "Vacina criada com sucesso!",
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
      <LayoutPrincipal
        telaAtiva="vacina"
        totalPetsExterno={pets.length}
        abrirMenuAoVoltar={route?.params?.abrirMenuAoVoltar}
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
                  color={COLORS.textPrimary}
                />
              </TouchableOpacity>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Nova Vacina</Text>
              <Text style={styles.headerSubtitle}>
                Registre a aplicação e o reforço do pet
              </Text>
            </View>
            {!isDesktop && (
              <TouchableOpacity style={styles.iconButton} onPress={openMenu}>
                <Ionicons
                  name="menu-outline"
                  size={26}
                  color={COLORS.textPrimary}
                />
              </TouchableOpacity>
            )}
          </View>
        )}
      >
        <View style={styles.card}>
          {carregandoPets ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Carregando seus pets...</Text>
            </View>
          ) : (
            <>
              <Text style={styles.label}>
                Selecione o pet <Text style={styles.required}>*</Text>
              </Text>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setBuscaPet("");
                  setPetModalVisible(true);
                }}
                style={[styles.petSelector, erros.pet && styles.inputError]}
              >
                <View style={styles.petSelectorLeft}>
                  <View
                    style={[
                      styles.petSelectorBadge,
                      !petSelecionado && styles.petSelectorBadgeNeutral,
                    ]}
                  >
                    <Ionicons
                      name={iconeEspecie(petSelecionado?.tipo)}
                      size={18}
                      color={
                        petSelecionado ? COLORS.primary : COLORS.textSecondary
                      }
                    />
                  </View>
                  <View style={styles.petSelectorTexts}>
                    <Text
                      style={[
                        styles.petSelectorText,
                        !petSelecionado && styles.petSelectorPlaceholder,
                      ]}
                      numberOfLines={1}
                    >
                      {petSelecionado
                        ? petSelecionado.nome
                        : "Selecione um pet..."}
                    </Text>
                    {petSelecionado?.tipo ? (
                      <Text style={styles.petSelectorSub} numberOfLines={1}>
                        {petSelecionado.tipo}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              {pets.length === 0 && (
                <View style={styles.emptyPetsInline}>
                  <Text style={styles.emptyPetsInlineText}>
                    Você ainda não possui pets cadastrados.
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.emptyPetsInlineBtn}
                    onPress={() => navigation.navigate("TelaCadastroPet")}
                  >
                    <Ionicons
                      name="add-circle-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                    <Text style={styles.emptyPetsInlineBtnText}>
                      Cadastrar Pet
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
              {erros.pet && <Text style={styles.erroTexto}>{erros.pet}</Text>}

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

              <Text style={styles.label}>
                Data de reforço <Text style={styles.optional}>(opcional)</Text>
              </Text>
              <SeletorData
                valor={dataReforco}
                aoMudar={setDataReforco}
                placeholder="Selecionar data"
                containerStyle={{ marginBottom: 14 }}
              />

              {Boolean(dataReforco) && (
                <View style={styles.lembreteBox}>
                  <View style={styles.lembreteHeader}>
                    <Ionicons
                      name="notifications-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                    <Text style={styles.lembreteTitle}>
                      Quando lembrar no celular?
                    </Text>
                  </View>
                  <View style={styles.lembreteChipsRow}>
                    {OPCOES_LEMBRETE.map((opcao) => {
                      const ativo = diasAntecedencia === opcao.dias;
                      return (
                        <TouchableOpacity
                          key={opcao.dias}
                          activeOpacity={0.8}
                          style={[
                            styles.lembreteChip,
                            ativo && styles.lembreteChipAtivo,
                          ]}
                          onPress={() => setDiasAntecedencia(opcao.dias)}
                        >
                          <Text
                            style={[
                              styles.lembreteChipText,
                              ativo && styles.lembreteChipTextAtivo,
                            ]}
                          >
                            {opcao.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <Text style={styles.lembreteHint}>
                    {diasAntecedencia === 0
                      ? "Você receberá um alerta às 09:00 no dia do reforço."
                      : `Você receberá um alerta ${
                          diasAntecedencia === 1
                            ? "1 dia antes"
                            : `${diasAntecedencia} dias antes`
                        } e outro no dia às 09:00.`}
                  </Text>
                </View>
              )}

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
      </LayoutPrincipal>

      <Modal
        visible={petModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPetModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setPetModalVisible(false)}
        >
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selecionar Pet</Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setPetModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {pets.length > 4 && (
              <View style={styles.searchBox}>
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={COLORS.textSecondary}
                />
                <TextInput
                  placeholder="Buscar pet pelo nome..."
                  placeholderTextColor={COLORS.textSecondary}
                  value={buscaPet}
                  onChangeText={setBuscaPet}
                  style={styles.searchInput}
                />
              </View>
            )}

            {pets.length === 0 ? (
              <View style={styles.modalEmptyBox}>
                <View style={styles.modalEmptyBadge}>
                  <Ionicons
                    name="paw-outline"
                    size={26}
                    color={COLORS.primary}
                  />
                </View>
                <Text style={styles.modalEmptyText}>
                  Você ainda não possui pets cadastrados
                </Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.modalEmptyBtn}
                  onPress={() => {
                    setPetModalVisible(false);
                    navigation.navigate("TelaCadastroPet");
                  }}
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={18}
                    color={COLORS.surface}
                  />
                  <Text style={styles.modalEmptyBtnText}>Cadastrar Pet</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView
                style={styles.modalList}
                showsVerticalScrollIndicator={false}
              >
                {petsFiltrados.length === 0 ? (
                  <Text style={styles.noResultsText}>
                    Nenhum pet encontrado com "{buscaPet}".
                  </Text>
                ) : (
                  petsFiltrados.map((pet) => {
                    const selecionado = selectedPetId === pet.id.toString();
                    return (
                      <TouchableOpacity
                        key={pet.id}
                        activeOpacity={0.75}
                        style={[
                          styles.petOption,
                          selecionado && styles.petOptionSelected,
                        ]}
                        onPress={() => {
                          setSelectedPetId(pet.id.toString());
                          limparErro("pet");
                          setPetModalVisible(false);
                        }}
                      >
                        <View style={styles.petOptionIcon}>
                          <Ionicons
                            name={iconeEspecie(pet.tipo)}
                            size={20}
                            color={COLORS.primary}
                          />
                        </View>
                        <View style={styles.petOptionInfo}>
                          <Text style={styles.petOptionName}>{pet.nome}</Text>
                          {pet.tipo ? (
                            <Text style={styles.petOptionType}>{pet.tipo}</Text>
                          ) : null}
                        </View>
                        {selecionado && (
                          <Ionicons
                            name="checkmark-circle"
                            size={22}
                            color={COLORS.primary}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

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
    width: "100%",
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
  petSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  petSelectorLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  petSelectorBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  petSelectorBadgeNeutral: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  petSelectorTexts: {
    flex: 1,
  },
  petSelectorText: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  petSelectorPlaceholder: {
    fontWeight: "400",
    color: COLORS.textSecondary,
  },
  petSelectorSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  emptyPetsInline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: -6,
    marginBottom: 14,
  },
  emptyPetsInlineText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  emptyPetsInlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  emptyPetsInlineBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
  },
  lembreteBox: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  lembreteHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  lembreteTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  lembreteChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  lembreteChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  lembreteChipAtivo: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  lembreteChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  lembreteChipTextAtivo: {
    color: COLORS.primary,
  },
  lembreteHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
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
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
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
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  modalList: {
    maxHeight: 320,
  },
  petOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    marginBottom: 8,
  },
  petOptionSelected: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  petOptionIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  petOptionInfo: {
    flex: 1,
  },
  petOptionName: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  petOptionType: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  noResultsText: {
    textAlign: "center",
    color: COLORS.textSecondary,
    fontSize: 14,
    paddingVertical: 20,
  },
  modalEmptyBox: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 12,
  },
  modalEmptyBadge: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  modalEmptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
  },
  modalEmptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
  },
  modalEmptyBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.surface,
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