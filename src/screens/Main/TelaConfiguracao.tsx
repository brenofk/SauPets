// src/screens/Main/TelaConfiguracao.tsx
import React, { useContext, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Switch,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  useNavigation,
  useRoute,
  RouteProp,
  useFocusEffect,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../routes/AppRoutes";
import { AuthContext } from "../../contexts/AuthContext";
import { useTheme, ThemePreference } from "../../contexts/ThemeContext";
import { API_URL } from "../../config/config";
import { ColorBlindMode, FontScaleMode, ThemeColors } from "../../estilos/cores";
import ModalFeedback, { TipoFeedback } from "../../components/ModalFeedback";
import { LayoutPrincipal } from "../../components/LayoutPrincipal";
import {
  isLembretesAtivos,
  setLembretesAtivos,
  enviarNotificacaoTeste,
  sincronizarLembretesVacinas,
  solicitarPermissaoNotificacoes,
} from "../../services/notificacoes";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type ConfigRouteProp = RouteProp<RootStackParamList, "TelaConfiguracao">;

export default function TelaConfiguracao() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ConfigRouteProp>();
  const { user, signOut, authFetch } = useContext(AuthContext);
  const {
    colors,
    preference,
    setPreference,
    colorBlindMode,
    setColorBlindMode,
    highContrast,
    setHighContrast,
    fontScaleMode,
    fontScale,
    setFontScaleMode,
  } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);
  const [excluindo, setExcluindo] = useState(false);
  const [lembretesAtivos, setLembretesAtivosState] = useState(true);
  const [testandoNotificacao, setTestandoNotificacao] = useState(false);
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

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      isLembretesAtivos().then((val) => {
        if (ativo) setLembretesAtivosState(val);
      });
      return () => {
        ativo = false;
      };
    }, [])
  );

  const handleToggleLembretes = async (novoValor: boolean) => {
    if (Platform.OS === "web") {
      setFeedback({
        visible: true,
        tipo: "erro",
        titulo: "Disponível no celular",
        mensagem:
          "As notificações locais de lembrete funcionam nos aplicativos Android e iOS.",
      });
      return;
    }

    if (novoValor) {
      const permitido = await solicitarPermissaoNotificacoes();
      if (!permitido) {
        setFeedback({
          visible: true,
          tipo: "erro",
          titulo: "Permissão necessária",
          mensagem:
            "Ative as notificações do SauPet nas configurações do seu aparelho para receber lembretes.",
        });
        return;
      }
    }

    setLembretesAtivosState(novoValor);
    await setLembretesAtivos(novoValor);

    if (novoValor && user?.id) {
      try {
        const res = await authFetch(`${API_URL}/vacinas/${user.id}`);
        if (res.ok) {
          const vacinas = await res.json();
          if (Array.isArray(vacinas)) {
            await sincronizarLembretesVacinas(vacinas);
          }
        }
      } catch (error) {
        console.error("Erro ao sincronizar lembretes:", error);
      }
    }
  };

  const handleTestarNotificacao = async () => {
    if (Platform.OS === "web") {
      setFeedback({
        visible: true,
        tipo: "erro",
        titulo: "Disponível no celular",
        mensagem:
          "Abra o SauPet pelo Expo Go no Android ou iOS para testar as notificações no aparelho.",
      });
      return;
    }

    try {
      setTestandoNotificacao(true);
      const enviado = await enviarNotificacaoTeste();
      if (enviado) {
        setFeedback({
          visible: true,
          tipo: "sucesso",
          titulo: "Teste agendado!",
          mensagem:
            "Você receberá uma notificação de teste no celular em 5 segundos.",
        });
      } else {
        setFeedback({
          visible: true,
          tipo: "erro",
          titulo: "Permissão negada",
          mensagem:
            "Não foi possível agendar o teste. Verifique se as notificações estão liberadas no aparelho.",
        });
      }
    } finally {
      setTestandoNotificacao(false);
    }
  };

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
        desabilitarBuscaPets={excluindo || Boolean(feedback.sairAoFechar)}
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
                    color={colors.textPrimary}
                  />
                </TouchableOpacity>
              )}
              <View style={styles.headerTextGroup}>
                <Text style={styles.headerText}>Configurações</Text>
                <Text style={styles.headerSubtitle}>
                  Gerencie os dados da sua conta e notificações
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
                    color={colors.textPrimary}
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* Card Aparência e Acessibilidade */}
            <View style={styles.card}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons
                  name="accessibility-outline"
                  size={18}
                  color={colors.primary}
                />
                <Text
                  style={[styles.cardSectionTitle, { marginBottom: 0 }]}
                >
                  Aparência e Acessibilidade
                </Text>
              </View>

              <Text style={styles.subSectionLabel}>Tema</Text>
              <View style={styles.themeRow}>
                {(
                  [
                    { id: "light", label: "Claro", icon: "sunny-outline" },
                    { id: "dark", label: "Escuro", icon: "moon-outline" },
                    {
                      id: "system",
                      label: "Sistema",
                      icon: "phone-portrait-outline",
                    },
                  ] as {
                    id: ThemePreference;
                    label: string;
                    icon: keyof typeof Ionicons.glyphMap;
                  }[]
                ).map((item) => {
                  const ativo = preference === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.8}
                      onPress={() => setPreference(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Tema ${item.label}`}
                      accessibilityState={{ selected: ativo }}
                      style={[
                        styles.themeChip,
                        ativo && styles.themeChipActive,
                      ]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={16}
                        color={ativo ? colors.primary : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.themeChipText,
                          ativo && styles.themeChipTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.subSectionLabel, { marginTop: 14 }]}>
                Daltonismo
              </Text>
              <View style={styles.colorBlindList}>
                {(
                  [
                    {
                      id: "none",
                      titulo: "Padrão",
                      descricao: "Cores originais do aplicativo",
                    },
                    {
                      id: "red-green",
                      titulo: "Vermelho / Verde",
                      descricao:
                        "Deuteranomalia, Deuteranopia, Protanomalia e Protanopia",
                    },
                    {
                      id: "blue-yellow",
                      titulo: "Azul / Amarelo",
                      descricao: "Tritanomalia e Tritanopia",
                    },
                  ] as {
                    id: ColorBlindMode;
                    titulo: string;
                    descricao: string;
                  }[]
                ).map((opcao) => {
                  const ativo = colorBlindMode === opcao.id;
                  return (
                    <TouchableOpacity
                      key={opcao.id}
                      activeOpacity={0.8}
                      onPress={() => setColorBlindMode(opcao.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Modo de daltonismo ${opcao.titulo}: ${opcao.descricao}`}
                      accessibilityState={{ selected: ativo }}
                      style={[
                        styles.colorBlindCard,
                        ativo && styles.colorBlindCardActive,
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.colorBlindTitle,
                            ativo && styles.colorBlindTitleActive,
                          ]}
                        >
                          {opcao.titulo}
                        </Text>
                        <Text style={styles.colorBlindDesc}>
                          {opcao.descricao}
                        </Text>
                      </View>
                      {ativo && (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color={colors.primary}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.subSectionLabel, { marginTop: 14 }]}>
                Contraste
              </Text>
              <View style={styles.highContrastRow}>
                <View
                  style={[
                    styles.optionIconBox,
                    { backgroundColor: colors.primaryLight },
                  ]}
                >
                  <Ionicons
                    name="contrast-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionText}>Alto contraste</Text>
                  <Text style={styles.optionSubtext}>
                    Aumenta o contraste de fundos, textos e bordas para
                    facilitar a leitura
                  </Text>
                </View>
                <Switch
                  value={highContrast}
                  onValueChange={setHighContrast}
                  accessibilityRole="switch"
                  accessibilityLabel="Ativar alto contraste"
                  accessibilityState={{ checked: highContrast }}
                  trackColor={{
                    false: colors.border,
                    true: colors.primaryLight,
                  }}
                  thumbColor={
                    highContrast ? colors.primary : colors.textSecondary
                  }
                />
              </View>

              <Text style={[styles.subSectionLabel, { marginTop: 14 }]}>
                Tamanho da fonte
              </Text>
              <View style={styles.themeRow}>
                {(
                  [
                    { id: "normal", label: "Normal", pct: "100%" },
                    { id: "large", label: "Grande", pct: "115%" },
                    { id: "extra-large", label: "Extra grande", pct: "130%" },
                  ] as { id: FontScaleMode; label: string; pct: string }[]
                ).map((opcao) => {
                  const ativo = fontScaleMode === opcao.id;
                  return (
                    <TouchableOpacity
                      key={opcao.id}
                      onPress={() => setFontScaleMode(opcao.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Tamanho da fonte ${opcao.label} (${opcao.pct})`}
                      accessibilityState={{ selected: ativo }}
                      style={[
                        styles.themeChip,
                        ativo && styles.themeChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.fontScaleBadge,
                          ativo && styles.themeChipTextActive,
                        ]}
                      >
                        A
                      </Text>
                      <Text
                        style={[
                          styles.themeChipText,
                          ativo && styles.themeChipTextActive,
                        ]}
                      >
                        {opcao.label} ({opcao.pct})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.fontPreviewText}>
                Exemplo de leitura com o tamanho selecionado
              </Text>

              <Text style={[styles.subSectionLabel, { marginTop: 14 }]}>
                Prévia das cores de status
              </Text>
              <View style={styles.previewRow}>
                {[
                  {
                    label: "Principal",
                    cor: colors.primary,
                    fundo: colors.primaryLight,
                  },
                  {
                    label: "Alerta",
                    cor: colors.warning,
                    fundo: colors.warningLight,
                  },
                  {
                    label: "Atrasado",
                    cor: colors.danger,
                    fundo: colors.dangerLight,
                  },
                  {
                    label: "Info",
                    cor: colors.info,
                    fundo: colors.infoLight,
                  },
                ].map((status) => (
                  <View
                    key={status.label}
                    style={[
                      styles.previewBadge,
                      {
                        backgroundColor: status.fundo,
                        borderColor: status.cor,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.previewDot,
                        { backgroundColor: status.cor },
                      ]}
                    />
                    <Text
                      style={[styles.previewLabel, { color: status.cor }]}
                    >
                      {status.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Card Notificações */}
            <View style={styles.card}>
              <Text style={styles.cardSectionTitle}>Notificações</Text>

              <View style={styles.optionButton}>
                <View
                  style={[
                    styles.optionIconBox,
                    { backgroundColor: colors.primaryLight },
                  ]}
                >
                  <Ionicons
                    name="notifications-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionText}>Lembretes de vacinas</Text>
                  <Text style={styles.optionSubtext}>
                    Alertas automáticos antes e no dia do reforço
                  </Text>
                </View>
                <Switch
                  value={lembretesAtivos}
                  onValueChange={handleToggleLembretes}
                  trackColor={{
                    false: colors.border,
                    true: colors.primaryLight,
                  }}
                  thumbColor={
                    lembretesAtivos ? colors.primary : colors.textSecondary
                  }
                />
              </View>

              <TouchableOpacity
                style={[styles.optionButton, styles.lastOptionButton]}
                onPress={handleTestarNotificacao}
                disabled={testandoNotificacao || excluindo}
              >
                <View
                  style={[
                    styles.optionIconBox,
                    { backgroundColor: colors.infoLight },
                  ]}
                >
                  {testandoNotificacao ? (
                    <ActivityIndicator size="small" color={colors.info} />
                  ) : (
                    <Ionicons
                      name="paper-plane-outline"
                      size={20}
                      color={colors.info}
                    />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionText}>Testar notificação</Text>
                  <Text style={styles.optionSubtext}>
                    Dispara um lembrete de exemplo em 5 segundos
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {/* Card Conta */}
            <View style={styles.card}>
              <View style={styles.accountSummary}>
                <View style={styles.avatar}>
                  {user?.foto_url ? (
                    <Image
                      source={{ uri: user.foto_url }}
                      style={styles.avatarImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <Ionicons name="person" size={20} color={colors.primary} />
                  )}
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
                    { backgroundColor: colors.primaryLight },
                  ]}
                >
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <Text style={styles.optionText}>Alterar dados</Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textSecondary}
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
                    { backgroundColor: colors.dangerLight },
                  ]}
                >
                  {excluindo ? (
                    <ActivityIndicator size="small" color={colors.danger} />
                  ) : (
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color={colors.danger}
                    />
                  )}
                </View>
                <Text style={[styles.optionText, { color: colors.danger }]}>
                  {excluindo ? "Excluindo conta..." : "Excluir conta"}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.danger}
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
                <Ionicons name="home-outline" size={18} color={colors.primary} />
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
        autoCloseMs={feedback.sairAoFechar ? 3500 : undefined}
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

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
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
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: "center",
      alignItems: "center",
    },
    headerTextGroup: {
      flex: 1,
    },
    headerText: {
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
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: "#0F172A",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
      elevation: 2,
      marginBottom: 16,
    },
    cardSectionTitle: {
      fontSize: fs(13),
      fontWeight: "700",
      color: colors.textSecondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 6,
    },
    sectionHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 14,
    },
    subSectionLabel: {
      fontSize: fs(13),
      fontWeight: "600",
      color: colors.textPrimary,
      marginBottom: 8,
    },
    themeRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    themeChip: {
      flex: 1,
      minWidth: 96,
      minHeight: 42,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 10,
      paddingHorizontal: 8,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.bg,
    },
    themeChipActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    themeChipText: {
      fontSize: fs(13),
      fontWeight: "600",
      color: colors.textSecondary,
    },
    themeChipTextActive: {
      color: colors.primary,
      fontWeight: "700",
    },
    fontScaleBadge: {
      fontSize: fs(14),
      fontWeight: "800",
      color: colors.textSecondary,
    },
    fontPreviewText: {
      fontSize: fs(14),
      lineHeight: fs(20),
      color: colors.textPrimary,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingVertical: 10,
      paddingHorizontal: 12,
      marginTop: 10,
    },
    colorBlindList: {
      gap: 8,
    },
    colorBlindCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.bg,
    },
    colorBlindCardActive: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },
    colorBlindTitle: {
      fontSize: fs(14),
      fontWeight: "700",
      color: colors.textPrimary,
    },
    colorBlindTitleActive: {
      color: colors.primary,
    },
    colorBlindDesc: {
      fontSize: fs(12),
      color: colors.textSecondary,
      marginTop: 2,
    },
    highContrastRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.bg,
    },
    previewRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    previewBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1,
    },
    previewDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    previewLabel: {
      fontSize: fs(12),
      fontWeight: "700",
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
      backgroundColor: colors.primaryLight,
      justifyContent: "center",
      alignItems: "center",
      overflow: "hidden",
    },
    avatarImage: {
      width: 42,
      height: 42,
      borderRadius: 21,
    },
    accountName: {
      fontSize: fs(16),
      fontWeight: "700",
      color: colors.textPrimary,
    },
    accountEmail: {
      fontSize: fs(13),
      color: colors.textSecondary,
      marginTop: 2,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 14,
    },
    optionButton: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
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
      fontSize: fs(15),
      fontWeight: "600",
      color: colors.textPrimary,
    },
    optionSubtext: {
      fontSize: fs(12),
      color: colors.textSecondary,
      marginTop: 2,
    },
    secondaryButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.primary,
      paddingVertical: 13,
      borderRadius: 12,
    },
    secondaryButtonText: {
      color: colors.primary,
      fontSize: fs(15),
      fontWeight: "600",
    },
  });
}