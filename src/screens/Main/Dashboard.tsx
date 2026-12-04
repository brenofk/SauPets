// src/screens/Main/Dashboard.tsx
import React, { useState, useContext, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Modal,
  Alert,
  Animated,
  Pressable,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { AuthContext } from "../../contexts/AuthContext";
import { API_URL } from "../../config/config";
import { useFocusEffect } from "@react-navigation/native";

const COLORS = {
  bg: "#F7F9FC",
  surface: "#FFFFFF",
  border: "#E2E8F0",
  primary: "#1B7A4E",
  primaryLight: "#E8F5EE",
  textPrimary: "#1E293B",
  textSecondary: "#64748B",
  danger: "#DC2626",
  dangerLight: "#FEE2E2",
  warning: "#D97706",
  warningLight: "#FEF3C7",
  info: "#2563EB",
  infoLight: "#DBEAFE",
};

type Pet = {
  id: string;
  nome: string;
  tipo: string;
  sexo?: string;
  peso?: number | null;
  created_at?: string;
};

type Vacina = {
  id: number;
  pet_id: number;
  nome_vacina: string;
  data_aplicacao?: string | null;
  data_reforco?: string | null;
  veterinario?: string | null;
  pet?: { nome: string } | null;
};

type Stats = {
  totalPets: number;
  totalVaccines: number;
  upcomingVaccines: number;
  overdueVaccines: number;
};

type Props = {
  navigation: any;
};

export default function Dashboard({ navigation }: Props) {
  const { user, signOut } = useContext(AuthContext);

  const [stats, setStats] = useState<Stats>({
    totalPets: 0,
    totalVaccines: 0,
    upcomingVaccines: 0,
    overdueVaccines: 0,
  });

  const [recentPets, setRecentPets] = useState<Pet[]>([]);
  const [vacinas, setVacinas] = useState<Vacina[]>([]);

  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingPets, setLoadingPets] = useState(true);

  const [menuVisible, setMenuVisible] = useState(false);
  const slideAnim = useState(new Animated.Value(-300))[0];

  // =========================
  // Modal de confirmação e sucesso
  // =========================
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [confirmType, setConfirmType] = useState<"pet" | "vacina" | null>(null);
  const [confirmItem, setConfirmItem] = useState<Pet | Vacina | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  // =========================
  // Modais de edição
  // =========================
  const [editPetModalVisible, setEditPetModalVisible] = useState(false);
  const [editedNome, setEditedNome] = useState("");
  const [editedTipo, setEditedTipo] = useState("Cachorro");
  const [editedSexo, setEditedSexo] = useState("Macho");
  const [editedPeso, setEditedPeso] = useState("");

  const [editVacinaModalVisible, setEditVacinaModalVisible] = useState(false);
  const [editedNomeVacina, setEditedNomeVacina] = useState("");
  const [editedDataAplicacao, setEditedDataAplicacao] = useState("");
  const [editedDataReforco, setEditedDataReforco] = useState("");
  const [editedVeterinario, setEditedVeterinario] = useState("");

  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);
  const [selectedVacina, setSelectedVacina] = useState<Vacina | null>(null);

  // =========================
  // Menu lateral
  // =========================
  const openMenu = () => {
    setMenuVisible(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(slideAnim, {
      toValue: -300,
      duration: 250,
      useNativeDriver: false,
    }).start(() => setMenuVisible(false));
  };

  // =========================
  // Fetch Dashboard
  // =========================
  const fetchDashboardData = useCallback(async () => {
    try {
      if (!user?.id) return;
      setLoadingPets(true);
      setLoadingStats(true);

      // Pets
      const petsResponse = await fetch(`${API_URL}/pets/${user.id}`);
      const petsDataRaw = await petsResponse.json();
      const petsData: Pet[] = Array.isArray(petsDataRaw) ? petsDataRaw : [];
      setRecentPets(petsData);

      // Vacinas
      const vacinasResponse = await fetch(`${API_URL}/vacinas/${user.id}`);
      const vacinasDataRaw = await vacinasResponse.json();
      const vacinasData: Vacina[] = Array.isArray(vacinasDataRaw) ? vacinasDataRaw : [];
      setVacinas(vacinasData);

      // Estatísticas
      const today = new Date();
      const in30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

      let upcoming = 0;
      let overdue = 0;
      vacinasData.forEach((v) => {
        if (v.data_reforco) {
          const nextDose = new Date(v.data_reforco);
          if (nextDose < today) overdue++;
          else if (nextDose < in30Days) upcoming++;
        }
      });

      setStats({
        totalPets: petsData.length,
        totalVaccines: vacinasData.length,
        upcomingVaccines: upcoming,
        overdueVaccines: overdue,
      });
    } catch (error) {
      console.error("Erro ao carregar dados do dashboard:", error);
    } finally {
      setLoadingStats(false);
      setLoadingPets(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [fetchDashboardData])
  );

  // =========================
  // Logout
  // =========================
  const handleLogout = async () => {
    await signOut();
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  // =========================
  // Editar Pet
  // =========================
  const handleEditPet = (pet: Pet) => {
    setSelectedPet(pet);
    setEditedNome(pet.nome ?? "");
    setEditedTipo(pet.tipo ?? "Cachorro");
    setEditedSexo(pet.sexo ?? "Macho");
    setEditedPeso(pet.peso !== undefined && pet.peso !== null ? String(pet.peso) : "");
    setEditPetModalVisible(true);
  };

  const saveEditedPet = async () => {
    if (!selectedPet) return;
    try {
      const payload = {
        nome: editedNome,
        tipo: editedTipo,
        sexo: editedSexo,
        peso: editedPeso !== "" ? Number(editedPeso) : null,
      };
      const res = await fetch(`${API_URL}/pets/${selectedPet.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Erro ao atualizar pet");
      setEditPetModalVisible(false);
      setSelectedPet(null);
      await fetchDashboardData();
    } catch (error) {
      console.error("Erro ao salvar pet:", error);
      Alert.alert("Erro", "Não foi possível atualizar o pet.");
    }
  };

  // =========================
  // Editar Vacina
  // =========================
  const handleEditVacina = (v: Vacina) => {
    setSelectedVacina(v);
    setEditedNomeVacina(v.nome_vacina ?? "");
    setEditedDataAplicacao(v.data_aplicacao ?? "");
    setEditedDataReforco(v.data_reforco ?? "");
    setEditedVeterinario(v.veterinario ?? "");
    setEditVacinaModalVisible(true);
  };

  const saveEditedVacina = async () => {
    if (!selectedVacina) return;
    try {
      const payload = {
        nome_vacina: editedNomeVacina,
        data_aplicacao: editedDataAplicacao || null,
        data_reforco: editedDataReforco || null,
        veterinario: editedVeterinario || null,
      };
      const res = await fetch(`${API_URL}/vacinas/${selectedVacina.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Erro ao atualizar vacina");
      setEditVacinaModalVisible(false);
      setSelectedVacina(null);
      await fetchDashboardData();
    } catch (error) {
      console.error("Erro ao salvar vacina:", error);
      Alert.alert("Erro", "Não foi possível atualizar a vacina.");
    }
  };

  // =========================
  // Exclusão com modal de confirmação
  // =========================
  const requestDelete = (type: "pet" | "vacina", item: Pet | Vacina) => {
    setConfirmType(type);
    setConfirmItem(item);
    setConfirmModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!confirmItem || !confirmType) return;
    try {
      const endpoint = confirmType === "pet" ? "pets" : "vacinas";
      const id = confirmItem.id;
      const res = await fetch(`${API_URL}/${endpoint}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Erro ao excluir");
      setSuccessMessage(
        confirmType === "pet"
          ? `Pet "${(confirmItem as Pet).nome}" excluído com sucesso!`
          : `Vacina "${(confirmItem as Vacina).nome_vacina}" excluída com sucesso!`
      );
      setConfirmModalVisible(false);
      setConfirmItem(null);
      setConfirmType(null);
      await fetchDashboardData();
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (error) {
      console.error("Erro ao excluir:", error);
      Alert.alert("Erro", "Não foi possível excluir.");
    }
  };

  const cancelDelete = () => {
    setConfirmModalVisible(false);
    setConfirmItem(null);
    setConfirmType(null);
  };

  // =========================
  // JSX
  // =========================
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Cabeçalho */}
        <View style={styles.headerContainer}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.headerTextGroup}>
            <Text style={styles.greetingLabel}>Bem-vindo de volta</Text>
            <Text style={styles.headerText} numberOfLines={1}>
              {user?.name || user?.email || "Usuário"}
            </Text>
          </View>
          <TouchableOpacity style={styles.menuButton} onPress={openMenu}>
            <Ionicons name="menu-outline" size={26} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Estatísticas (Grid 2x2) */}
        {loadingStats ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <View style={[styles.statIconBox, { backgroundColor: COLORS.primaryLight }]}>
                <Ionicons name="paw-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.statValue}>{stats.totalPets}</Text>
              <Text style={styles.statLabel}>Meus Pets</Text>
            </View>

            <View style={styles.statCard}>
              <View style={[styles.statIconBox, { backgroundColor: COLORS.infoLight }]}>
                <Ionicons name="medkit-outline" size={20} color={COLORS.info} />
              </View>
              <Text style={styles.statValue}>{stats.totalVaccines}</Text>
              <Text style={styles.statLabel}>Vacinas</Text>
            </View>

            <View style={styles.statCard}>
              <View style={[styles.statIconBox, { backgroundColor: COLORS.warningLight }]}>
                <Ionicons name="calendar-outline" size={20} color={COLORS.warning} />
              </View>
              <Text style={styles.statValue}>{stats.upcomingVaccines}</Text>
              <Text style={styles.statLabel}>Próximas</Text>
            </View>

            <View style={styles.statCard}>
              <View style={[styles.statIconBox, { backgroundColor: COLORS.dangerLight }]}>
                <Ionicons name="alert-circle-outline" size={20} color={COLORS.danger} />
              </View>
              <Text style={styles.statValue}>{stats.overdueVaccines}</Text>
              <Text style={styles.statLabel}>Atrasadas</Text>
            </View>
          </View>
        )}

        {/* Ações rápidas */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.primaryActionButton}
            onPress={() => navigation.navigate("TelaCadastroPet")}
          >
            <Ionicons name="add" size={20} color="#FFF" />
            <Text style={styles.primaryActionText}>Adicionar Pet</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryActionButton}
            onPress={() => navigation.navigate("TelaCadastroVacinas")}
          >
            <Ionicons name="add" size={20} color={COLORS.primary} />
            <Text style={styles.secondaryActionText}>Adicionar Vacina</Text>
          </TouchableOpacity>
        </View>

        {/* Mensagem de sucesso */}
        {successMessage ? (
          <View style={styles.successBanner}>
            <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
            <Text style={styles.successBannerText}>{successMessage}</Text>
          </View>
        ) : null}

        {/* Lista de Pets */}
        <Text style={styles.sectionTitle}>Pets Recentes</Text>
        {loadingPets ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 16 }} />
        ) : recentPets.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="paw-outline" size={28} color={COLORS.textSecondary} />
            <Text style={styles.emptyCardText}>Nenhum pet cadastrado ainda.</Text>
          </View>
        ) : (
          recentPets.map((item) => (
            <View key={item.id.toString()} style={styles.itemCard}>
              <TouchableOpacity
                style={styles.itemCardInner}
                onPress={() => handleEditPet(item)}
              >
                <Text style={styles.itemTitle}>{item.nome}</Text>
                <Text style={styles.itemSubtitle}>
                  {item.tipo}
                  {item.sexo ? ` • ${item.sexo}` : ""}
                  {item.peso ? ` • ${item.peso} kg` : ""}
                </Text>
              </TouchableOpacity>
              <View style={styles.itemButtons}>
                <TouchableOpacity
                  onPress={() => handleEditPet(item)}
                  style={styles.iconButton}
                >
                  <Ionicons name="pencil-outline" size={18} color={COLORS.primary} />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => requestDelete("pet", item)}
                  style={[styles.iconButton, styles.deleteIconButton]}
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* Lista de Vacinas */}
        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Vacinas Recentes</Text>
        {vacinas.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="medkit-outline" size={28} color={COLORS.textSecondary} />
            <Text style={styles.emptyCardText}>Nenhuma vacina registrada ainda.</Text>
          </View>
        ) : (
          vacinas.map((item) => (
            <View key={item.id.toString()} style={styles.itemCard}>
              <TouchableOpacity
                style={styles.itemCardInner}
                onPress={() => handleEditVacina(item)}
              >
                <Text style={styles.itemTitle}>{item.nome_vacina}</Text>
                <Text style={styles.itemSubtitle}>Pet: {item.pet?.nome ?? "—"}</Text>
                <Text style={styles.itemMeta}>
                  Próxima dose:{" "}
                  {item.data_reforco
                    ? new Date(item.data_reforco).toLocaleDateString("pt-BR")
                    : "—"}
                </Text>
              </TouchableOpacity>

              <View style={styles.itemButtons}>
                <TouchableOpacity
                  onPress={() => handleEditVacina(item)}
                  style={styles.iconButton}
                >
                  <Ionicons name="pencil-outline" size={18} color={COLORS.primary} />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => requestDelete("vacina", item)}
                  style={[styles.iconButton, styles.deleteIconButton]}
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* ============================================ */}
      {/* Modal de confirmação */}
      <Modal visible={confirmModalVisible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Confirmação</Text>
            <Text style={styles.modalMessage}>
              {confirmType === "pet"
                ? `Deseja excluir o pet "${(confirmItem as Pet)?.nome}"?`
                : `Deseja excluir a vacina "${(confirmItem as Vacina)?.nome_vacina}"?`}
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={cancelDelete}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalDangerButton]}
                onPress={confirmDelete}
              >
                <Text style={styles.modalButtonText}>Excluir</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ============================================ */}
      {/* Menu lateral */}
      <Modal transparent visible={menuVisible} animationType="none">
        <Pressable style={styles.overlay} onPress={closeMenu} />
        <Animated.View
          style={[styles.sideMenu, { transform: [{ translateX: slideAnim }] }]}
        >
          <Text style={styles.menuTitle}>SaúPet</Text>
          <View style={styles.menuDivider} />

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => {
              closeMenu();
              navigation.navigate("TelaConfiguracao");
            }}
          >
            <Ionicons name="settings-outline" size={22} color={COLORS.textPrimary} />
            <Text style={styles.menuItemText}>Configurações</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={async () => {
              closeMenu();
              await handleLogout();
            }}
          >
            <Ionicons name="log-out-outline" size={22} color={COLORS.danger} />
            <Text style={[styles.menuItemText, { color: COLORS.danger }]}>Sair</Text>
          </TouchableOpacity>
        </Animated.View>
      </Modal>

      {/* ============================================ */}
      {/* Modal de edição Pet */}
      <Modal visible={editPetModalVisible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Editar Pet</Text>

            <TextInput
              placeholder="Nome"
              value={editedNome}
              onChangeText={setEditedNome}
              style={styles.input}
            />

            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={editedTipo}
                onValueChange={(v) => setEditedTipo(v)}
                style={styles.picker}
              >
                <Picker.Item label="Cachorro" value="Cachorro" />
                <Picker.Item label="Gato" value="Gato" />
              </Picker>
            </View>

            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={editedSexo}
                onValueChange={(v) => setEditedSexo(v)}
                style={styles.picker}
              >
                <Picker.Item label="Macho" value="Macho" />
                <Picker.Item label="Fêmea" value="Fêmea" />
              </Picker>
            </View>

            <TextInput
              placeholder="Peso (kg)"
              keyboardType="numeric"
              value={editedPeso}
              onChangeText={setEditedPeso}
              style={styles.input}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={() => setEditPetModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalPrimaryButton]}
                onPress={saveEditedPet}
              >
                <Text style={styles.modalButtonText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ============================================ */}
      {/* Modal de edição Vacina */}
      <Modal visible={editVacinaModalVisible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Editar Vacina</Text>

            <TextInput
              placeholder="Nome da Vacina"
              value={editedNomeVacina}
              onChangeText={setEditedNomeVacina}
              style={styles.input}
            />

            <TextInput
              placeholder="Data Aplicação"
              value={editedDataAplicacao}
              onChangeText={setEditedDataAplicacao}
              style={styles.input}
            />

            <TextInput
              placeholder="Data Reforço"
              value={editedDataReforco}
              onChangeText={setEditedDataReforco}
              style={styles.input}
            />

            <TextInput
              placeholder="Veterinário"
              value={editedVeterinario}
              onChangeText={setEditedVeterinario}
              style={styles.input}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={() => setEditVacinaModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalPrimaryButton]}
                onPress={saveEditedVacina}
              >
                <Text style={styles.modalButtonText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#C6E7D4",
  },
  headerTextGroup: {
    flex: 1,
    marginLeft: 12,
  },
  greetingLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  headerText: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  menuButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingBox: {
    paddingVertical: 30,
    alignItems: "center",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  statCard: {
    width: "48%",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  statIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  primaryActionButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
  },
  primaryActionText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 14,
  },
  secondaryActionButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
  },
  secondaryActionText: {
    color: COLORS.primary,
    fontWeight: "600",
    fontSize: 14,
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: "#B7DFC8",
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  successBannerText: {
    color: COLORS.primary,
    fontWeight: "600",
    fontSize: 13,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 8,
  },
  emptyCardText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 10,
  },
  itemCardInner: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  itemSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  itemButtons: {
    flexDirection: "row",
    gap: 8,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  deleteIconButton: {
    backgroundColor: COLORS.dangerLight,
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    padding: 20,
    borderRadius: 16,
    width: "90%",
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  modalMessage: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginBottom: 16,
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
    backgroundColor: COLORS.primary,
  },
  modalDangerButton: {
    backgroundColor: COLORS.danger,
  },
  modalCancelButton: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalButtonText: {
    color: "#FFF",
    fontWeight: "600",
  },
  modalCancelText: {
    color: COLORS.textPrimary,
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    backgroundColor: COLORS.bg,
    color: COLORS.textPrimary,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: COLORS.bg,
    overflow: "hidden",
  },
  picker: {
    color: COLORS.textPrimary,
  },
  sideMenu: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 280,
    backgroundColor: COLORS.surface,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  menuTitle: {
    fontWeight: "700",
    fontSize: 22,
    color: COLORS.primary,
    marginBottom: 16,
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: "500",
    color: COLORS.textPrimary,
    marginLeft: 12,
  },
});