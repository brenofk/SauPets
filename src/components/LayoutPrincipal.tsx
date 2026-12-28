// src/components/LayoutPrincipal.tsx
import React, { useState, useContext, useCallback, useRef, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  Animated,
  Pressable,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../routes/AppRoutes";
import { AuthContext } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { API_URL } from "../config/config";
import { ThemeColors } from "../estilos/cores";
import { MenuLateral, TelaAtivaMenu } from "./MenuLateral";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type LayoutPrincipalProps = {
  children: React.ReactNode;
  telaAtiva: TelaAtivaMenu;
  totalPetsExterno?: number;
  abrirMenuAoVoltar?: boolean;
  onLimparAbrirMenu?: () => void;
  desabilitarBuscaPets?: boolean;
  renderHeader?: (helpers: {
    isDesktop: boolean;
    openMenu: () => void;
  }) => React.ReactNode;
};

export function LayoutPrincipal({
  children,
  telaAtiva,
  totalPetsExterno,
  abrirMenuAoVoltar,
  onLimparAbrirMenu,
  desabilitarBuscaPets = false,
  renderHeader,
}: LayoutPrincipalProps): React.ReactElement {
  const navigation = useNavigation<NavigationProp>();
  const { user, signOut, authFetch } = useContext(AuthContext);
  const { colors, fontScale } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);
  const { width } = useWindowDimensions();

  const isTabletOrDesktop = width >= 768;
  const isDesktop = width >= 1024;

  const [totalPetsInterno, setTotalPetsInterno] = useState(0);
  const [menuVisible, setMenuVisible] = useState(false);
  const [sobreModalVisible, setSobreModalVisible] = useState(false);
  const slideAnim = useState(new Animated.Value(-300))[0];

  const onLimparAbrirMenuRef = useRef(onLimparAbrirMenu);
  onLimparAbrirMenuRef.current = onLimparAbrirMenu;

  const totalPets = totalPetsExterno ?? totalPetsInterno;

  const openMenu = useCallback(() => {
    if (isDesktop) return;
    setMenuVisible(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [isDesktop, slideAnim]);

  const closeMenu = useCallback(() => {
    if (isDesktop) return;
    Animated.timing(slideAnim, {
      toValue: -300,
      duration: 250,
      useNativeDriver: false,
    }).start(() => setMenuVisible(false));
  }, [isDesktop, slideAnim]);

  useFocusEffect(
    useCallback(() => {
      if (!desabilitarBuscaPets && totalPetsExterno === undefined && user?.id) {
        authFetch(`${API_URL}/pets/${user.id}`)
          .then((res) => (res.ok ? res.json() : []))
          .then((data) =>
            setTotalPetsInterno(Array.isArray(data) ? data.length : 0)
          )
          .catch(() => {});
      }

      if (abrirMenuAoVoltar) {
        if (!isDesktop) {
          openMenu();
        }
        onLimparAbrirMenuRef.current?.();
      }
    }, [
      desabilitarBuscaPets,
      totalPetsExterno,
      user?.id,
      authFetch,
      abrirMenuAoVoltar,
      isDesktop,
      openMenu,
    ])
  );

  const handleLogout = async () => {
    await signOut();
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  const menuLateralElement = (
    <MenuLateral
      visible={menuVisible}
      slideAnim={slideAnim}
      onClose={closeMenu}
      user={user}
      totalPets={totalPets}
      permanente={isDesktop}
      telaAtiva={telaAtiva}
      onNavigateInicio={() => {
        closeMenu();
        if (telaAtiva !== "inicio") {
          navigation.navigate("Dashboard");
        }
      }}
      onNavigateCadastroPet={() => {
        closeMenu();
        if (telaAtiva !== "pet") {
          navigation.navigate("TelaCadastroPet");
        }
      }}
      onNavigateCadastroVacina={() => {
        closeMenu();
        if (telaAtiva !== "vacina") {
          navigation.navigate("TelaCadastroVacinas");
        }
      }}
      onNavigateConfiguracoes={() => {
        closeMenu();
        if (telaAtiva !== "configuracoes") {
          navigation.navigate("TelaConfiguracao");
        }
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

  return (
    <View style={[styles.screen, isDesktop && styles.screenDesktop]}>
      {isDesktop && menuLateralElement}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.container,
          isTabletOrDesktop && styles.containerDesktop,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {renderHeader?.({ isDesktop, openMenu })}
        {children}
      </ScrollView>

      {!isDesktop && menuLateralElement}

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
      flexGrow: 1,
      padding: 20,
      paddingBottom: 40,
    },
    containerDesktop: {
      paddingHorizontal: 32,
      paddingTop: 28,
    },
    overlay: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "rgba(15, 23, 42, 0.45)",
    },
    sobreCard: {
      backgroundColor: colors.surface,
      padding: 24,
      borderRadius: 20,
      width: "90%",
      maxWidth: 380,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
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
      color: colors.surface,
    },
  });
}