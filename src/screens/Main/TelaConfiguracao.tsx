// src/screens/Main/TelaConfiguracao.tsx
import React, { useContext, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../routes/AppRoutes";
import { AuthContext } from "../../contexts/AuthContext";
import { API_URL } from "../../config/config";
import { COLORS } from "../../estilos/cores";
import ModalFeedback, { TipoFeedback } from "../../components/ModalFeedback";
import { LayoutPrincipal } from "../../components/LayoutPrincipal";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type ConfigRouteProp = RouteProp<RootStackParamList, "TelaConfiguracao">;

export default function TelaConfiguracao() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ConfigRouteProp>();
  const { user, signOut, authFetch } = useContext(AuthContext);
  const [excluindo, setExcluindo] = useState(false);
  const [confirmarExclusaoVisible, setConfirmarExclusaoVisible] =
    useState(false);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    tipo: TipoFeedback;
    titulo: string;
    mensagem: string;
    sairAoFechar?: boolean;
  }>({
    visible: false,
    tipo: "sucesso",
    titulo: "",
    mensagem: "",
  });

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

  const handleAlterarDados = () => {
    navigation.navigate("TelaAlterarInfoUser");
  };

  const handleExcluirConta = () => {
    setConfirmarExclusaoVisible(true);
  };

  const confirmarExclusaoConta = async () => {
    try {
      if (!user?.id) return;
      setExcluindo(true);

      const response = await authFetch(`${API_URL}/usuarios/${user.id}`, {
        method: "DELETE",
      });

      if (response.status === 401 || response.status === 403) {
        setConfirmarExclusaoVisible(false);
        return;
      }

      if (response.ok) {
        setConfirmarExclusaoVisible(false);
        setFeedback({
          visible: true,
          tipo: "sucesso",
          titulo: "Sucesso!",
          mensagem: "Usuário excluído com sucesso!",
          sairAoFechar: true,
        });
      } else {
        const data = await response.json().catch(() => ({}));
        const msg = data.error || "Não foi possível excluir a conta.";
        setConfirmarExclusaoVisible(false);
        setFeedback({
          visible: true,
          tipo: "erro",
          titulo: "Erro",
          mensagem: msg,
        });
      }
    } catch (error) {
      console.error(error);
      setConfirmarExclusaoVisible(false);
      setFeedback({
        visible: true,
        tipo: "erro",
        titulo: "Erro",
        mensagem: "Erro ao excluir a conta.",
      });
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <>
      <LayoutPrincipal
        telaAtiva="configuracoes"
        abrirMenuAoVoltar={route.params?.abrirMenuAoVoltar}
        onLimparAbrirMenu={() =>
          navigation.setParams({ abrirMenuAoVoltar: undefined })
        }
        renderHeader={({ isDesktop, openMenu }) => (
          <>
            {/* Cabeçalho */}
            <View style={styles.headerContainer}>
              {!isDesktop && (
                <TouchableOpacity
                  style={styles.iconActionButton}
                  onPress={() => handleVoltar(isDesktop)}
                >
                  <Ionicons
                    name="arrow-back"
                    size={22}
                    color={COLORS.textPrimary}
                  />
                </TouchableOpacity>
              )}
              <View style={styles.headerTextGroup}>
                <Text style={styles.headerText}>Configurações</Text>
                <Text style={styles.headerSubtitle}>
                  Gerencie os dados da sua conta
                </Text>
              </View>
              {!isDesktop && (
                <TouchableOpacity
                  style={styles.iconActionButton}
                  onPress={openMenu}
                >
                  <Ionicons
                    name="menu-outline"
                    size={26}
                    color={COLORS.textPrimary}
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* Card Conta */}
            <View style={styles.card}>
              <View style={styles.accountSummary}>
                <View style={styles.avatar}>
                  <Ionicons name="person" size={20} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.accountName} numberOfLines={1}>
                    {user?.name || "Usuário"}
                  </Text>
                  {user?.email ? (
                    <Text style={styles.accountEmail} numberOfLines={1}>
                      {user.email}
                    </Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.optionButton}
                onPress={handleAlterarDados}
                disabled={excluindo}
              >
                <View
                  style={[
                    styles.optionIconBox,
                    { backgroundColor: COLORS.primaryLight },
                  ]}
                >
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color={COLORS.primary}
                  />
                </View>
                <Text style={styles.optionText}>Alterar dados</Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.optionButton, styles.lastOptionButton]}
                onPress={handleExcluirConta}
                disabled={excluindo}
              >
                <View
                  style={[
                    styles.optionIconBox,
                    { backgroundColor: COLORS.dangerLight },
                  ]}
                >
                  {excluindo ? (
                    <ActivityIndicator size="small" color={COLORS.danger} />
                  ) : (
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color={COLORS.danger}
                    />
                  )}
                </View>
                <Text style={[styles.optionText, { color: COLORS.danger }]}>
                  {excluindo ? "Excluindo conta..." : "Excluir conta"}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={COLORS.danger}
                />
              </TouchableOpacity>
            </View>

            {/* Botão secundário para voltar ao início (exibido apenas no mobile/tablet) */}
            {!isDesktop && (
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => navigation.navigate("Dashboard")}
                disabled={excluindo}
              >
                <Ionicons name="home-outline" size={18} color={COLORS.primary} />
                <Text style={styles.secondaryButtonText}>Voltar ao Início</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      >
        {null}
      </LayoutPrincipal>

      <ModalFeedback
        visible={confirmarExclusaoVisible}
        tipo="confirmacao"
        titulo="Excluir Conta"
        mensagem="Deseja realmente excluir sua conta? Esta ação é irreversível e todas as informações do usuário, seus pets e vacinas serão excluídas."
        textoBotaoConfirmar="Excluir"
        carregando={excluindo}
        onConfirmar={confirmarExclusaoConta}
        onFechar={() => setConfirmarExclusaoVisible(false)}
      />

      <ModalFeedback
        visible={feedback.visible}
        tipo={feedback.tipo}
        titulo={feedback.titulo}
        mensagem={feedback.mensagem}
        onFechar={async () => {
          const deveSair = feedback.sairAoFechar;
          setFeedback((prev) => ({ ...prev, visible: false }));
          if (deveSair) {
            await signOut();
          }
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 24,
  },
  iconActionButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTextGroup: {
    flex: 1,
  },
  headerText: {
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
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 16,
  },
  accountSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  accountName: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  accountEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },
  optionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  lastOptionButton: {
    borderBottomWidth: 0,
    paddingBottom: 4,
  },
  optionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  optionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  secondaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "600",
  },
});