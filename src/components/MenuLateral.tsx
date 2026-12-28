// src/components/MenuLateral.tsx
import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Pressable,
  ScrollView,
  Platform,
  useWindowDimensions,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Ellipse, Path, G } from "react-native-svg";
import { ThemeColors } from "../estilos/cores";
import { useTheme } from "../contexts/ThemeContext";

export type TelaAtivaMenu = "inicio" | "pet" | "vacina" | "configuracoes";

type MenuLateralProps = {
  visible: boolean;
  slideAnim: Animated.Value;
  onClose: () => void;
  user: { name?: string; email?: string; foto_url?: string | null } | null;
  totalPets: number;
  onNavigateInicio: () => void;
  onNavigateCadastroPet: () => void;
  onNavigateCadastroVacina: () => void;
  onNavigateConfiguracoes: () => void;
  onOpenSobre: () => void;
  onLogout: () => Promise<void> | void;
  permanente?: boolean;
  telaAtiva?: TelaAtivaMenu;
};

function IlustracaoGatinho({ colors }: { colors: ThemeColors }): React.ReactElement {
  return (
    <Svg width={68} height={68} viewBox="0 0 80 80">
      {/* Fundo suave */}
      <Circle cx="40" cy="40" r="38" fill={colors.primaryLight} />
      <Circle
        cx="40"
        cy="40"
        r="34"
        fill="none"
        stroke={colors.primary}
        strokeOpacity={0.15}
        strokeWidth={1.5}
      />

      {/* Fio do novelo */}
      <Path
        d="M52 60 C44 64, 34 62, 26 65"
        fill="none"
        stroke={colors.primary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeOpacity={0.55}
      />

      {/* Novelo de lã */}
      <G>
        <Circle cx="58" cy="56" r="10" fill={colors.primary} />
        <Path
          d="M50 53 C55 49, 62 50, 66 54"
          fill="none"
          stroke={colors.surface}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeOpacity={0.85}
        />
        <Path
          d="M50 58 C56 55, 62 57, 66 60"
          fill="none"
          stroke={colors.surface}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeOpacity={0.85}
        />
        <Path
          d="M54 47 C56 53, 55 60, 58 65"
          fill="none"
          stroke={colors.surface}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeOpacity={0.75}
        />
      </G>

      {/* Cauda do gatinho */}
      <Path
        d="M21 54 C13 50, 12 39, 18 35"
        fill="none"
        stroke={colors.primary}
        strokeWidth={4.5}
        strokeLinecap="round"
      />

      {/* Corpo do gatinho */}
      <Ellipse cx="31" cy="50" rx="12" ry="11" fill={colors.primary} />
      <Ellipse
        cx="32"
        cy="51"
        rx="6"
        ry="7"
        fill={colors.surface}
        fillOpacity={0.22}
      />

      {/* Patinha brincando com o novelo */}
      <Ellipse
        cx="44"
        cy="55"
        rx="5.5"
        ry="3.5"
        fill={colors.primary}
        rotation={-12}
        origin="44, 55"
      />

      {/* Orelhas */}
      <Path d="M21 31 L20 19 L30 26 Z" fill={colors.primary} />
      <Path d="M35 26 L44 19 L43 31 Z" fill={colors.primary} />
      <Path
        d="M22.5 29 L22 22 L28 26 Z"
        fill={colors.surface}
        fillOpacity={0.5}
      />
      <Path
        d="M36.5 26 L42 22 L41.5 29 Z"
        fill={colors.surface}
        fillOpacity={0.5}
      />

      {/* Cabeça */}
      <Circle cx="32" cy="34" r="12" fill={colors.primary} />

      {/* Olhos */}
      <Circle cx="27.5" cy="33" r="1.8" fill={colors.surface} />
      <Circle cx="36.5" cy="33" r="1.8" fill={colors.surface} />
      <Circle cx="28" cy="32.5" r="0.7" fill={colors.textPrimary} />
      <Circle cx="37" cy="32.5" r="0.7" fill={colors.textPrimary} />

      {/* Focinho */}
      <Ellipse cx="32" cy="36.5" rx="2" ry="1.3" fill={colors.surface} />
      <Path
        d="M29.5 38.5 Q32 40.5 34.5 38.5"
        fill="none"
        stroke={colors.surface}
        strokeWidth={1.3}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function MenuLateral({
  visible,
  slideAnim,
  onClose,
  user,
  totalPets,
  onNavigateInicio,
  onNavigateCadastroPet,
  onNavigateCadastroVacina,
  onNavigateConfiguracoes,
  onOpenSobre,
  onLogout,
  permanente,
  telaAtiva = "inicio",
}: MenuLateralProps): React.ReactElement {
  const { width } = useWindowDimensions();
  const isDesktop = permanente ?? width >= 1024;
  const { colors, isDark, toggleTheme, fontScale } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);

  const textoPets =
    totalPets === 1 ? "1 pet cadastrado" : `${totalPets} pets cadastrados`;

  const isInicioAtivo = telaAtiva === "inicio";
  const isPetAtivo = telaAtiva === "pet";
  const isVacinaAtiva = telaAtiva === "vacina";
  const isConfigAtivo = telaAtiva === "configuracoes";

  const conteudoMenu = (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      {/* Topo: Cabeçalho Ilustrado + Cartão do Tutor + Navegação */}
      <View>
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <IlustracaoGatinho colors={colors} />
            <View style={styles.brandTextBox}>
              <Text style={styles.brandTitle}>SauPet</Text>
              <Text style={styles.brandSubtitle}>
                Cuidando de quem te faz feliz
              </Text>
            </View>
          </View>

          {!isDesktop && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Fechar menu"
            >
              <Ionicons
                name="close-outline"
                size={22}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Cartão do Tutor */}
        <View style={styles.tutorCard}>
          <View style={styles.tutorTopRow}>
            <View style={styles.tutorAvatar}>
              {user?.foto_url ? (
                <Image
                  source={{ uri: user.foto_url }}
                  style={{ width: 40, height: 40, borderRadius: 20 }}
                />
              ) : (
                <Ionicons
                  name="person-outline"
                  size={20}
                  color={colors.primary}
                />
              )}
            </View>
            <View style={styles.tutorInfo}>
              <Text style={styles.tutorName} numberOfLines={1}>
                {user?.name || "Tutor"}
              </Text>
              {!!user?.email && (
                <Text style={styles.tutorEmail} numberOfLines={1}>
                  {user.email}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.petsBadge}>
            <Ionicons name="paw-outline" size={13} color={colors.primary} />
            <Text style={styles.petsBadgeText}>{textoPets}</Text>
          </View>
        </View>

        {/* Seção Navegação */}
        <Text style={styles.sectionTitle}>Navegação</Text>

        <TouchableOpacity
          activeOpacity={0.75}
          style={[styles.menuItem, isInicioAtivo && styles.menuItemActive]}
          onPress={onNavigateInicio}
        >
          <View style={[styles.iconBox, isInicioAtivo && styles.iconBoxActive]}>
            <Ionicons
              name="home-outline"
              size={18}
              color={isInicioAtivo ? colors.surface : colors.primary}
            />
          </View>
          <View style={styles.menuTextCol}>
            <Text
              style={[
                styles.menuItemText,
                isInicioAtivo && styles.menuItemTextActive,
              ]}
            >
              Início
            </Text>
            <Text style={styles.menuItemSub}>Painel principal</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          style={[styles.menuItem, isPetAtivo && styles.menuItemActive]}
          onPress={onNavigateCadastroPet}
        >
          <View style={[styles.iconBox, isPetAtivo && styles.iconBoxActive]}>
            <Ionicons
              name="paw-outline"
              size={18}
              color={isPetAtivo ? colors.surface : colors.primary}
            />
          </View>
          <View style={styles.menuTextCol}>
            <Text
              style={[
                styles.menuItemText,
                isPetAtivo && styles.menuItemTextActive,
              ]}
            >
              Cadastrar Pet
            </Text>
            <Text style={styles.menuItemSub}>Adicionar novo pet</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          style={[styles.menuItem, isVacinaAtiva && styles.menuItemActive]}
          onPress={onNavigateCadastroVacina}
        >
          <View style={[styles.iconBox, isVacinaAtiva && styles.iconBoxActive]}>
            <Ionicons
              name="medkit-outline"
              size={18}
              color={isVacinaAtiva ? colors.surface : colors.primary}
            />
          </View>
          <View style={styles.menuTextCol}>
            <Text
              style={[
                styles.menuItemText,
                isVacinaAtiva && styles.menuItemTextActive,
              ]}
            >
              Nova Vacina
            </Text>
            <Text style={styles.menuItemSub}>Carteira Vacinal</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Rodapé: Conta e Sistema */}
      <View style={styles.bottomSection}>
        <View style={styles.divider} />
        <Text style={styles.sectionTitle}>Conta e Sistema</Text>

        {/* Botão rápido de alternância Claro / Escuro */}
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.menuItem}
          onPress={toggleTheme}
          accessibilityRole="button"
          accessibilityLabel={
            isDark ? "Ativar modo claro" : "Ativar modo escuro"
          }
        >
          <View style={styles.iconBox}>
            <Ionicons
              name={isDark ? "sunny-outline" : "moon-outline"}
              size={18}
              color={isDark ? colors.warning : colors.textPrimary}
            />
          </View>
          <Text style={styles.menuItemText}>
            {isDark ? "Modo Claro" : "Modo Escuro"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.menuItem}
          onPress={onNavigateConfiguracoes}
          accessibilityRole="button"
          accessibilityLabel="Acessibilidade"
        >
          <View style={styles.iconBox}>
            <Ionicons
              name="accessibility-outline"
              size={18}
              color={colors.primary}
            />
          </View>
          <Text style={styles.menuItemText}>Acessibilidade</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          style={[styles.menuItem, isConfigAtivo && styles.menuItemActive]}
          onPress={onNavigateConfiguracoes}
        >
          <View style={[styles.iconBox, isConfigAtivo && styles.iconBoxActive]}>
            <Ionicons
              name="settings-outline"
              size={18}
              color={isConfigAtivo ? colors.surface : colors.textPrimary}
            />
          </View>
          <Text
            style={[
              styles.menuItemText,
              isConfigAtivo && styles.menuItemTextActive,
            ]}
          >
            Configurações
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.menuItem}
          onPress={onOpenSobre}
        >
          <View style={styles.iconBox}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={colors.textPrimary}
            />
          </View>
          <Text style={styles.menuItemText}>Sobre o SauPet</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          style={[styles.menuItem, styles.logoutItem]}
          onPress={onLogout}
        >
          <View style={[styles.iconBox, styles.iconBoxDanger]}>
            <Ionicons
              name="log-out-outline"
              size={18}
              color={colors.danger}
            />
          </View>
          <Text style={[styles.menuItemText, { color: colors.danger }]}>
            Sair
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // Modo Desktop / Notebook: barra lateral permanente
  if (isDesktop) {
    return <View style={styles.permanentSidebar}>{conteudoMenu}</View>;
  }

  // Modo Mobile / Tablet / iPad: drawer deslizante em Modal
  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose} />
      <Animated.View
        style={[styles.sideMenu, { transform: [{ translateX: slideAnim }] }]}
      >
        {conteudoMenu}
      </Animated.View>
    </Modal>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(15, 23, 42, 0.45)",
    },
    permanentSidebar: {
      width: 280,
      backgroundColor: colors.surface,
      borderRightWidth: 1,
      borderRightColor: colors.border,
      paddingTop: 24,
      paddingBottom: 20,
      paddingHorizontal: 18,
      height: "100%",
    },
    sideMenu: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      width: 300,
      maxWidth: "85%",
      backgroundColor: colors.surface,
      paddingTop: Platform.OS === "ios" ? 50 : 22,
      paddingBottom: 20,
      paddingHorizontal: 18,
      shadowColor: "#000",
      shadowOffset: { width: 4, height: 0 },
      shadowOpacity: 0.16,
      shadowRadius: 14,
      elevation: 12,
    },
    scrollContent: {
      flexGrow: 1,
      justifyContent: "space-between",
    },
    topBar: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      marginBottom: 14,
    },
    brandRow: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingRight: 8,
    },
    brandTextBox: {
      flex: 1,
    },
    brandTitle: {
      fontSize: fs(22),
      fontWeight: "800",
      color: colors.primary,
      letterSpacing: -0.3,
    },
    brandSubtitle: {
      fontSize: fs(12),
      color: colors.textSecondary,
      marginTop: 2,
      lineHeight: fs(16),
    },
    closeBtn: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    tutorCard: {
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 12,
      marginBottom: 18,
    },
    tutorTopRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    tutorAvatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    tutorInfo: {
      flex: 1,
    },
    tutorName: {
      fontSize: fs(14),
      fontWeight: "700",
      color: colors.textPrimary,
    },
    tutorEmail: {
      fontSize: fs(12),
      color: colors.textSecondary,
      marginTop: 1,
    },
    petsBadge: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 6,
      backgroundColor: colors.primaryLight,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 20,
      marginTop: 10,
    },
    petsBadgeText: {
      fontSize: fs(12),
      fontWeight: "600",
      color: colors.primary,
    },
    sectionTitle: {
      fontSize: fs(11),
      fontWeight: "700",
      color: colors.textSecondary,
      textTransform: "uppercase",
      letterSpacing: 0.7,
      marginBottom: 8,
      paddingHorizontal: 4,
    },
    menuItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 9,
      paddingHorizontal: 10,
      borderRadius: 12,
      marginBottom: 4,
    },
    menuItemActive: {
      backgroundColor: colors.primaryLight,
    },
    iconBox: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    iconBoxActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    iconBoxDanger: {
      backgroundColor: colors.dangerLight,
      borderColor: colors.dangerLight,
    },
    menuTextCol: {
      flex: 1,
    },
    menuItemText: {
      fontSize: fs(14),
      fontWeight: "600",
      color: colors.textPrimary,
    },
    menuItemTextActive: {
      color: colors.primary,
      fontWeight: "700",
    },
    menuItemSub: {
      fontSize: fs(11),
      color: colors.textSecondary,
      marginTop: 1,
    },
    bottomSection: {
      marginTop: 16,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginBottom: 14,
    },
    logoutItem: {
      marginTop: 2,
    },
  });
}