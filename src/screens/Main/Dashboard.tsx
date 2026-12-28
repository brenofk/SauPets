// src/screens/Main/Dashboard.tsx
import React, { useState, useContext, useCallback, useMemo } from "react";
import * as ImagePicker from "expo-image-picker";
import { SeletorData } from "../../components/SeletorData";
import { MenuLateral } from "../../components/MenuLateral";
import { SeletorFoto } from "../../components/SeletorFoto";
import ModalFeedback, { TipoFeedback } from "../../components/ModalFeedback";
import { fazerUploadFoto } from "../../utils/uploadFoto";
import { filtrarPesoDecimal } from "../../utils/formatadores";
import { validarOrdemDatasVacina } from "../../utils/validacoes";
import {
  agendarLembretesVacina,
  cancelarLembretesVacina,
  sincronizarLembretesVacinas,
} from "../../services/notificacoes";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Modal,
  Animated,
  Pressable,
  TextInput,
  Platform,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AuthContext } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { API_URL } from "../../config/config";
import { useFocusEffect } from "@react-navigation/native";
import { ThemeColors } from "../../estilos/cores";

type Pet = {
  id: string;
  nome: string;
  tipo: string;
  sexo?: string;
  peso?: number | null;
  foto_url?: string | null;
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
  route?: {
    params?: {
      abrirMenuAoVoltar?: boolean;
    };
  };
};

export default function Dashboard({ navigation, route }: Props) {
  const { user, signOut, authFetch } = useContext(AuthContext);
  const { colors, fontScale } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);
  const { width } = useWindowDimensions();
  const isTabletOrDesktop = width >= 768;
  const isDesktop = width >= 1024;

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
  const [excluindoItem, setExcluindoItem] = useState(false);
  const [sobreModalVisible, setSobreModalVisible] = useState(false);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    tipo: TipoFeedback;
    titulo: string;
    mensagem: string;
  }>({
    visible: false,
    tipo: "sucesso",
    titulo: "",
    mensagem: "",
  });

  const mostrarFeedback = (
    tipo: TipoFeedback,
    titulo: string,
    mensagem: string
  ) => {
    setFeedback({ visible: true, tipo, titulo, mensagem });
  };

  // =========================
  // Modais de edição
  // =========================
  const [editPetModalVisible, setEditPetModalVisible] = useState(false);
  const [editedNome, setEditedNome] = useState("");
  const [editedTipo, setEditedTipo] = useState("Cachorro");
  const [editedSexo, setEditedSexo] = useState("M");
  const [editedPeso, setEditedPeso] = useState("");
  const [editedFotoUrlAtual, setEditedFotoUrlAtual] = useState<string | null>(
    null
  );
  const [editedImagem, setEditedImagem] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [editedFotoRemovida, setEditedFotoRemovida] = useState(false);
  const [salvandoPet, setSalvandoPet] = useState(false);
  const [erroEditarPet, setErroEditarPet] = useState<string | null>(null);
  const [campoErroEditarPet, setCampoErroEditarPet] = useState<
    "nome" | "peso" | null
  >(null);
  const [petInputFocus, setPetInputFocus] = useState<"nome" | "peso" | null>(
    null
  );

  const [editVacinaModalVisible, setEditVacinaModalVisible] = useState(false);
  const [editedNomeVacina, setEditedNomeVacina] = useState("");
  const [editedDataAplicacao, setEditedDataAplicacao] = useState("");
  const [editedDataReforco, setEditedDataReforco] = useState("");
  const [editedVeterinario, setEditedVeterinario] = useState("");
  const [erroEditarVacina, setErroEditarVacina] = useState<string | null>(null);
  const [campoErroEditarVacina, setCampoErroEditarVacina] = useState<
    "nome" | "dataAplicacao" | "dataReforco" | null
  >(null);

  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);
  const [selectedVacina, setSelectedVacina] = useState<Vacina | null>(null);

  // =========================
  // Menu lateral
  // =========================
  const openMenu = () => {
    if (isDesktop) return;
    setMenuVisible(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  };

  const closeMenu = () => {
    if (isDesktop) return;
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
      const petsResponse = await authFetch(`${API_URL}/pets/${user.id}`);
      if (petsResponse.status === 401 || petsResponse.status === 403) return;
      const petsDataRaw = await petsResponse.json();
      const petsData: Pet[] = Array.isArray(petsDataRaw) ? petsDataRaw : [];
      setRecentPets(petsData);

      // Vacinas
      const vacinasResponse = await authFetch(`${API_URL}/vacinas/${user.id}`);
      if (vacinasResponse.status === 401 || vacinasResponse.status === 403)
        return;
      const vacinasDataRaw = await vacinasResponse.json();
      const vacinasData: Vacina[] = Array.isArray(vacinasDataRaw)
        ? vacinasDataRaw
        : [];
      setVacinas(vacinasData);

      // Sincroniza notificações agendadas no aparelho
      await sincronizarLembretesVacinas(
        vacinasData.map((v) => ({
          id: v.id,
          nome_vacina: v.nome_vacina,
          data_reforco: v.data_reforco,
          pet: v.pet ? { nome: v.pet.nome } : undefined,
        }))
      );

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
  }, [user, authFetch]);

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
      if (route?.params?.abrirMenuAoVoltar) {
        if (!isDesktop) {
          openMenu();
        }
        navigation.setParams({ abrirMenuAoVoltar: undefined });
      }
    }, [fetchDashboardData, route?.params?.abrirMenuAoVoltar, isDesktop])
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
    setEditedSexo(pet.sexo ?? "M");
    setEditedPeso(
      pet.peso !== undefined && pet.peso !== null
        ? String(pet.peso).replace(".", ",")
        : ""
    );
    setEditedFotoUrlAtual(pet.foto_url ?? null);
    setEditedImagem(null);
    setEditedFotoRemovida(false);
    setErroEditarPet(null);
    setCampoErroEditarPet(null);
    setEditPetModalVisible(true);
  };

  const fecharModalEditarPet = () => {
    setErroEditarPet(null);
    setCampoErroEditarPet(null);
    setEditPetModalVisible(false);
  };

  const saveEditedPet = async () => {
    if (!selectedPet) return;

    if (!editedNome.trim()) {
      setCampoErroEditarPet("nome");
      setErroEditarPet("Informe o nome do pet antes de salvar.");
      return;
    }

    const pesoNormalizado = editedPeso.trim().replace(",", ".");
    if (pesoNormalizado !== "") {
      const pesoNum = Number(pesoNormalizado);
      if (Number.isNaN(pesoNum) || pesoNum < 0) {
        setCampoErroEditarPet("peso");
        setErroEditarPet("Informe um peso válido (ex: 4,5 ou 4.5).");
        return;
      }
    }

    setErroEditarPet(null);
    setCampoErroEditarPet(null);

    try {
      setSalvandoPet(true);

      let fotoUrlFinal: string | null | undefined = undefined;
      if (editedImagem) {
        fotoUrlFinal = await fazerUploadFoto(editedImagem, authFetch);
      } else if (editedFotoRemovida) {
        fotoUrlFinal = null;
      }

      const payload: Record<string, string | number | null> = {
        nome: editedNome,
        tipo: editedTipo,
        sexo: editedSexo,
        peso: pesoNormalizado !== "" ? Number(pesoNormalizado) : null,
      };

      if (fotoUrlFinal !== undefined) {
        payload.foto_url = fotoUrlFinal;
      }

      const res = await authFetch(`${API_URL}/pets/${selectedPet.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401 || res.status === 403) {
        setEditPetModalVisible(false);
        return;
      }
      if (!res.ok) throw new Error("Erro ao atualizar pet");

      setEditPetModalVisible(false);
      setSelectedPet(null);
      setEditedImagem(null);
      setEditedFotoRemovida(false);
      await fetchDashboardData();
      mostrarFeedback("sucesso", "Sucesso!", "Pet atualizado com sucesso!");
    } catch (error: any) {
      console.error("Erro ao salvar pet:", error);
      setEditPetModalVisible(false);
      mostrarFeedback(
        "erro",
        "Erro",
        error?.message || "Não foi possível atualizar o pet."
      );
    } finally {
      setSalvandoPet(false);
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
    setErroEditarVacina(null);
    setCampoErroEditarVacina(null);
    setEditVacinaModalVisible(true);
  };

  const fecharModalEditarVacina = () => {
    setErroEditarVacina(null);
    setCampoErroEditarVacina(null);
    setEditVacinaModalVisible(false);
  };

  const saveEditedVacina = async () => {
    if (!selectedVacina) return;

    if (!editedNomeVacina.trim()) {
      setCampoErroEditarVacina("nome");
      setErroEditarVacina("Informe o nome da vacina antes de salvar.");
      return;
    }

    if (!editedDataAplicacao.trim()) {
      setCampoErroEditarVacina("dataAplicacao");
      setErroEditarVacina("Informe a data de aplicação da vacina.");
      return;
    }

    if (
      editedDataReforco.trim() &&
      !validarOrdemDatasVacina(editedDataAplicacao, editedDataReforco)
    ) {
      setCampoErroEditarVacina("dataReforco");
      setErroEditarVacina(
        "A data de reforço não pode ser anterior à data de aplicação."
      );
      return;
    }

    setErroEditarVacina(null);
    setCampoErroEditarVacina(null);

    try {
      const vacinaEditando = selectedVacina;
      const payload = {
        nome_vacina: editedNomeVacina.trim(),
        data_aplicacao: editedDataAplicacao || null,
        data_reforco: editedDataReforco || null,
        veterinario: editedVeterinario.trim() || null,
      };
      const res = await authFetch(`${API_URL}/vacinas/${vacinaEditando.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401 || res.status === 403) {
        setEditVacinaModalVisible(false);
        return;
      }
      if (!res.ok) throw new Error("Erro ao atualizar vacina");

      if (payload.data_reforco) {
        await agendarLembretesVacina({
          vacinaId: vacinaEditando.id,
          nomeVacina: payload.nome_vacina,
          nomePet: vacinaEditando.pet?.nome || "seu pet",
          dataReforco: payload.data_reforco,
        });
      } else {
        await cancelarLembretesVacina(vacinaEditando.id);
      }

      setEditVacinaModalVisible(false);
      setSelectedVacina(null);
      await fetchDashboardData();
      mostrarFeedback("sucesso", "Sucesso!", "Vacina atualizada com sucesso!");
    } catch (error) {
      console.error("Erro ao salvar vacina:", error);
      setEditVacinaModalVisible(false);
      mostrarFeedback("erro", "Erro", "Não foi possível atualizar a vacina.");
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
      setExcluindoItem(true);
      const endpoint = confirmType === "pet" ? "pets" : "vacinas";
      const tipoExcluido = confirmType;
      const id = confirmItem.id;
      const res = await authFetch(`${API_URL}/${endpoint}/${id}`, {
        method: "DELETE",
      });
      if (res.status === 401 || res.status === 403) {
        setConfirmModalVisible(false);
        return;
      }
      if (!res.ok) throw new Error("Erro ao excluir");

      if (tipoExcluido === "vacina") {
        await cancelarLembretesVacina(id);
      } else if (tipoExcluido === "pet") {
        const vacinasDoPet = vacinas.filter(
          (v) => Number(v.pet_id) === Number(id)
        );
        for (const v of vacinasDoPet) {
          await cancelarLembretesVacina(v.id);
        }
      }

      setConfirmModalVisible(false);
      setConfirmItem(null);
      setConfirmType(null);
      await fetchDashboardData();
      mostrarFeedback(
        "sucesso",
        "Sucesso!",
        tipoExcluido === "pet"
          ? "Pet excluído com sucesso!"
          : "Vacina excluída com sucesso!"
      );
    } catch (error) {
      console.error("Erro ao excluir:", error);
      setConfirmModalVisible(false);
      mostrarFeedback("erro", "Erro", "Não foi possível excluir.");
    } finally {
      setExcluindoItem(false);
    }
  };

  const cancelDelete = () => {
    setConfirmModalVisible(false);
    setConfirmItem(null);
    setConfirmType(null);
  };

  const statCardResponsiveStyle = [
    styles.statCard,
    isTabletOrDesktop && styles.statCardDesktop,
  ];

  const menuLateralElement = (
    <MenuLateral
      visible={menuVisible}
      slideAnim={slideAnim}
      onClose={closeMenu}
      user={user}
      totalPets={stats.totalPets}
      permanente={isDesktop}
      onNavigateInicio={closeMenu}
      onNavigateCadastroPet={() => {
        closeMenu();
        navigation.navigate("TelaCadastroPet");
      }}
      onNavigateCadastroVacina={() => {
        closeMenu();
        navigation.navigate("TelaCadastroVacinas");
      }}
      onNavigateConfiguracoes={() => {
        closeMenu();
        navigation.navigate("TelaConfiguracao");
      }}
      onOpenSobre={() => {
        closeMenu();
        setSobreModalVisible(true);
      }}
      onLogout={async () => {
        closeMenu();
        await handleLogout();
      }}
    />
  );

  // =========================
  // JSX
  // =========================
  return (
    <View style={[styles.screen, isDesktop && styles.screenDesktop]}>
      {/* No Desktop, o menu lateral fica fixo à esquerda */}
      {isDesktop && menuLateralElement}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.container,
          isTabletOrDesktop && styles.containerDesktop,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={styles.headerContainer}>
          <View style={styles.avatar}>
            {user?.foto_url ? (
              <Image
                source={{ uri: user.foto_url }}
                style={styles.avatarImage}
                resizeMode="cover"
              />
            ) : (
              <Ionicons name="person" size={24} color={colors.primary} />
            )}
          </View>
          <View style={styles.headerTextGroup}>
            <Text style={styles.greetingLabel}>Bem-vindo!</Text>
            <Text style={styles.headerText} numberOfLines={1}>
              {user?.name || user?.email || "Usuário"}
            </Text>
          </View>

          {!isDesktop && (
            <TouchableOpacity style={styles.menuButton} onPress={openMenu}>
              <Ionicons
                name="menu-outline"
                size={26}
                color={colors.textPrimary}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Estatísticas (Grid 2x2 no mobile, 4 colunas no tablet/desktop) */}
        {loadingStats ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <View style={styles.statsGrid}>
            <View style={statCardResponsiveStyle}>
              <View
                style={[
                  styles.statIconBox,
                  { backgroundColor: colors.primaryLight },
                ]}
              >
                <Ionicons name="paw-outline" size={20} color={colors.primary} />
              </View>
              <Text style={styles.statValue}>{stats.totalPets}</Text>
              <Text style={styles.statLabel}>Meus Pets</Text>
            </View>

            <View style={statCardResponsiveStyle}>
              <View
                style={[
                  styles.statIconBox,
                  { backgroundColor: colors.infoLight },
                ]}
              >
                <Ionicons name="medkit-outline" size={20} color={colors.info} />
              </View>
              <Text style={styles.statValue}>{stats.totalVaccines}</Text>
              <Text style={styles.statLabel}>Vacinas</Text>
            </View>

            <View style={statCardResponsiveStyle}>
              <View
                style={[
                  styles.statIconBox,
                  { backgroundColor: colors.warningLight },
                ]}
              >
                <Ionicons
                  name="calendar-outline"
                  size={20}
                  color={colors.warning}
                />
              </View>
              <Text style={styles.statValue}>{stats.upcomingVaccines}</Text>
              <Text style={styles.statLabel}>Próximos 30 dias</Text>
            </View>

            <View style={statCardResponsiveStyle}>
              <View
                style={[
                  styles.statIconBox,
                  { backgroundColor: colors.dangerLight },
                ]}
              >
                <Ionicons
                  name="alert-circle-outline"
                  size={20}
                  color={colors.danger}
                />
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
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.primaryActionText}>Adicionar Pet</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryActionButton}
            onPress={() => navigation.navigate("TelaCadastroVacinas")}
          >
            <Ionicons name="add" size={20} color={colors.primary} />
            <Text style={styles.secondaryActionText}>Adicionar Vacina</Text>
          </TouchableOpacity>
        </View>

        {/* Lista de Pets */}
        <Text style={styles.sectionTitle}>Meus Pets</Text>
        {loadingPets ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={{ marginVertical: 16 }}
          />
        ) : recentPets.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="paw-outline"
              size={28}
              color={colors.textSecondary}
            />
            <Text style={styles.emptyCardText}>
              Nenhum pet cadastrado ainda.
            </Text>
          </View>
        ) : (
          recentPets.map((item) => (
            <View key={item.id.toString()} style={styles.itemCard}>
              <TouchableOpacity
                style={styles.petCardInner}
                onPress={() => handleEditPet(item)}
              >
                {item.foto_url ? (
                  <Image
                    source={{ uri: item.foto_url }}
                    style={styles.petAvatar}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.petAvatarPlaceholder}>
                    <Ionicons
                      name="paw-outline"
                      size={20}
                      color={colors.primary}
                    />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{item.nome}</Text>
                  <Text style={styles.itemSubtitle}>
                    {item.tipo}
                    {item.sexo ? ` • ${item.sexo}` : ""}
                    {item.peso ? ` • ${item.peso} kg` : ""}
                  </Text>
                </View>
              </TouchableOpacity>
              <View style={styles.itemButtons}>
                <TouchableOpacity
                  onPress={() => handleEditPet(item)}
                  style={styles.iconButton}
                >
                  <Ionicons
                    name="pencil-outline"
                    size={18}
                    color={colors.primary}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => requestDelete("pet", item)}
                  style={[styles.iconButton, styles.deleteIconButton]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.danger}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* Lista de Vacinas */}
        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>
          Minhas Vacinas
        </Text>
        {vacinas.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="medkit-outline"
              size={28}
              color={colors.textSecondary}
            />
            <Text style={styles.emptyCardText}>
              Nenhuma vacina registrada ainda.
            </Text>
          </View>
        ) : (
          vacinas.map((item) => (
            <View key={item.id.toString()} style={styles.itemCard}>
              <TouchableOpacity
                style={styles.itemCardInner}
                onPress={() => handleEditVacina(item)}
              >
                <Text style={styles.itemTitle}>{item.nome_vacina}</Text>
                <Text style={styles.itemSubtitle}>
                  Pet: {item.pet?.nome ?? "—"}
                </Text>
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
                  <Ionicons
                    name="pencil-outline"
                    size={18}
                    color={colors.primary}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => requestDelete("vacina", item)}
                  style={[styles.iconButton, styles.deleteIconButton]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.danger}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* ============================================ */}
      {/* Modal de confirmação de exclusão */}
      <ModalFeedback
        visible={confirmModalVisible}
        tipo="confirmacao"
        titulo={confirmType === "pet" ? "Excluir Pet" : "Excluir Vacina"}
        mensagem={
          confirmType === "pet"
            ? "Deseja realmente excluir este pet? Esta ação é irreversível e todas as informações relacionadas a ele, bem como suas vacinas, serão excluídas."
            : "Deseja realmente excluir esta vacina? Esta ação é irreversível e todas as informações deste registro serão excluídas."
        }
        textoBotaoConfirmar="Excluir"
        carregando={excluindoItem}
        onConfirmar={confirmDelete}
        onFechar={cancelDelete}
      />

      {/* ============================================ */}
      {/* Modal de feedback (sucesso / erro) */}
      <ModalFeedback
        visible={feedback.visible}
        tipo={feedback.tipo}
        titulo={feedback.titulo}
        mensagem={feedback.mensagem}
        onFechar={() =>
          setFeedback((prev) => ({ ...prev, visible: false }))
        }
      />

      {/* ============================================ */}
      {/* No Mobile / Tablet / iPad, o menu lateral é renderizado como Modal */}
      {!isDesktop && menuLateralElement}

      {/* ============================================ */}
      {/* Modal Sobre o SauPet */}
      <Modal
        visible={sobreModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSobreModalVisible(false)}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => setSobreModalVisible(false)}
        >
          <Pressable
            style={styles.sobreCard}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.sobreHeader}>
              <View style={styles.sobreBadge}>
                <Ionicons name="paw" size={26} color={colors.primary} />
              </View>
              <Text style={styles.sobreTitle}>SauPet</Text>
              <View style={styles.sobreVersionBadge}>
                <Text style={styles.sobreVersionText}>v1.0.0</Text>
              </View>
            </View>

            <Text style={styles.sobreDesc}>
              Aplicativo desenvolvido com propósito educacional para auxiliar
              tutores no gerenciamento da saúde, cadastro e carteira vacinal de
              seus pets de forma prática e organizada.
            </Text>

            <View style={styles.sobreCreditsBox}>
              <Ionicons
                name="heart-outline"
                size={16}
                color={colors.primary}
              />
              <Text style={styles.sobreCreditsText}>
                Desenvolvido para a comunidade SauPet • Projeto Educacional
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.sobreCloseBtn}
              onPress={() => setSobreModalVisible(false)}
            >
              <Text style={styles.sobreCloseText}>Fechar</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ============================================ */}
      {/* Modal de edição Pet */}
      <Modal
        visible={editPetModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!salvandoPet) fecharModalEditarPet();
        }}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => {
            if (!salvandoPet) fecharModalEditarPet();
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
                onPress={fecharModalEditarPet}
                style={styles.petModalCloseBtn}
                disabled={salvandoPet}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.petModalDivider} />

            {/* Nome do pet */}
            <Text style={styles.petFieldLabel}>Nome do pet</Text>
            <TextInput
              placeholder="Ex: Rex"
              placeholderTextColor={colors.textSecondary}
              value={editedNome}
              onChangeText={(texto) => {
                setEditedNome(texto);
                if (erroEditarPet) setErroEditarPet(null);
                if (campoErroEditarPet === "nome") setCampoErroEditarPet(null);
              }}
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
                    onPress={() => setEditedTipo(item.value)}
                    style={[
                      styles.segmentedBtn,
                      selecionado && styles.segmentedBtnSelected,
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={
                        selecionado ? colors.primary : colors.textSecondary
                      }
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
                    onPress={() => setEditedSexo(item.value)}
                    style={[
                      styles.segmentedBtn,
                      selecionado && styles.segmentedBtnSelected,
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={
                        selecionado ? colors.primary : colors.textSecondary
                      }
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
                onChangeText={(texto) => {
                  setEditedPeso(filtrarPesoDecimal(texto));
                  if (erroEditarPet) setErroEditarPet(null);
                  if (campoErroEditarPet === "peso") {
                    setCampoErroEditarPet(null);
                  }
                }}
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
              onSelecionar={(asset) => {
                setEditedImagem(asset);
                setEditedFotoRemovida(false);
              }}
              onRemover={() => {
                setEditedImagem(null);
                setEditedFotoRemovida(true);
              }}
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
                onPress={fecharModalEditarPet}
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
                onPress={saveEditedPet}
                disabled={salvandoPet}
              >
                {salvandoPet ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons
                      name="checkmark"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.petSaveText}>Salvar</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ============================================ */}
      {/* Modal de edição Vacina */}
      <Modal
        visible={editVacinaModalVisible}
        transparent
        animationType="fade"
        onRequestClose={fecharModalEditarVacina}
      >
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Editar Vacina</Text>

            <TextInput
              placeholder="Nome da Vacina"
              placeholderTextColor={colors.textSecondary}
              value={editedNomeVacina}
              onChangeText={(texto) => {
                setEditedNomeVacina(texto);
                if (erroEditarVacina) setErroEditarVacina(null);
                if (campoErroEditarVacina === "nome") {
                  setCampoErroEditarVacina(null);
                }
              }}
              style={[
                styles.input,
                campoErroEditarVacina === "nome" && styles.petInputError,
              ]}
            />

            <SeletorData
              valor={editedDataAplicacao}
              aoMudar={(novaData) => {
                setEditedDataAplicacao(novaData);
                if (erroEditarVacina) setErroEditarVacina(null);
                if (campoErroEditarVacina === "dataAplicacao") {
                  setCampoErroEditarVacina(null);
                }
              }}
              placeholder="Data Aplicação"
              temErro={campoErroEditarVacina === "dataAplicacao"}
            />

            <SeletorData
              valor={editedDataReforco}
              aoMudar={(novaData) => {
                setEditedDataReforco(novaData);
                if (erroEditarVacina) setErroEditarVacina(null);
                if (campoErroEditarVacina === "dataReforco") {
                  setCampoErroEditarVacina(null);
                }
              }}
              placeholder="Data Reforço"
              temErro={campoErroEditarVacina === "dataReforco"}
            />

            <TextInput
              placeholder="Veterinário"
              placeholderTextColor={colors.textSecondary}
              value={editedVeterinario}
              onChangeText={setEditedVeterinario}
              style={styles.input}
            />

            {erroEditarVacina && (
              <Text style={styles.modalInlineError}>{erroEditarVacina}</Text>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={fecharModalEditarVacina}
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

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  screenDesktop: {
    flexDirection: "row",
  },
  container: {
    width: "100%",
    maxWidth: 860,
    alignSelf: "center",
    padding: 20,
    paddingBottom: 40,
  },
  containerDesktop: {
    paddingHorizontal: 32,
    paddingTop: 28,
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
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  avatarImage: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  headerTextGroup: {
    flex: 1,
    marginLeft: 12,
  },
  greetingLabel: {
    fontSize: fs(12),
    color: colors.textSecondary,
  },
  headerText: {
    fontSize: fs(18),
    fontWeight: "700",
    color: colors.textPrimary,
  },
  menuButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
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
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  statCardDesktop: {
    width: "23.5%",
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
    fontSize: fs(22),
    fontWeight: "700",
    color: colors.textPrimary,
  },
  statLabel: {
    fontSize: fs(13),
    color: colors.textSecondary,
    marginTop: 2,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 24,
  },
  primaryActionButton: {
    flex: 1,
    minWidth: 140,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  primaryActionText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: fs(14),
  },
  secondaryActionButton: {
    flex: 1,
    minWidth: 140,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  secondaryActionText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: fs(14),
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  successBannerText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: fs(13),
    flex: 1,
  },
  sectionTitle: {
    fontSize: fs(16),
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 8,
  },
  emptyCardText: {
    color: colors.textSecondary,
    fontSize: fs(14),
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  itemCardInner: {
    flex: 1,
  },
  petCardInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  petAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  petAvatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  itemTitle: {
    fontSize: fs(15),
    fontWeight: "700",
    color: colors.textPrimary,
  },
  itemSubtitle: {
    fontSize: fs(13),
    color: colors.textSecondary,
    marginTop: 2,
  },
  itemMeta: {
    fontSize: fs(12),
    color: colors.textSecondary,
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
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  deleteIconButton: {
    backgroundColor: colors.dangerLight,
  },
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
  modalMessage: {
    fontSize: fs(15),
    color: colors.textSecondary,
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
    backgroundColor: colors.primary,
  },
  modalDangerButton: {
    backgroundColor: colors.danger,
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
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    backgroundColor: colors.bg,
    color: colors.textPrimary,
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
  petFieldError: {
    fontSize: fs(12),
    color: colors.danger,
    fontWeight: "500",
    marginBottom: 14,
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
  sobreCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    borderRadius: 20,
    width: "90%",
    maxWidth: 380,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 10,
  },
  sobreHeader: {
    alignItems: "center",
    marginBottom: 14,
  },
  sobreBadge: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  sobreTitle: {
    fontSize: fs(22),
    fontWeight: "800",
    color: colors.textPrimary,
  },
  sobreVersionBadge: {
    marginTop: 6,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  sobreVersionText: {
    fontSize: fs(12),
    fontWeight: "700",
    color: colors.primary,
  },
  sobreDesc: {
    fontSize: fs(14),
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: fs(20),
    marginBottom: 16,
  },
  sobreCreditsBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 18,
    width: "100%",
    justifyContent: "center",
  },
  sobreCreditsText: {
    fontSize: fs(12),
    fontWeight: "600",
    color: colors.textPrimary,
    flexShrink: 1,
    textAlign: "center",
  },
  sobreCloseBtn: {
    width: "100%",
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  sobreCloseText: {
    fontSize: fs(14),
    fontWeight: "700",
    color: "#FFFFFF",
  },
  });
}