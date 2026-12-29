import React, { useContext, useMemo } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthContext } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { ThemeColors } from "../estilos/cores";

// Telas
import Login from "../screens/Auth/Login";
import Cadastro from "../screens/Auth/Cadastro";
import EsqueciSenha from "../screens/Auth/EsqueciSenha";
import Dashboard from "../screens/Main/Dashboard";
import TelaConfiguracao from "../screens/Main/TelaConfiguracao";
import TelaAlterarInfoUser from "../screens/Main/TelaAlterarInfoUser";
import TelaCadastroPet from "../screens/Pets/TelaCadastroPet";
import TelaCadastroVacinas from "../screens/Pets/TelaCadastroVacinas";

export type RootStackParamList = {
  Login: undefined;
  Cadastro: undefined;
  EsqueciSenha: undefined;
  Dashboard: { abrirMenuAoVoltar?: boolean } | undefined;
  TelaConfiguracao: { abrirMenuAoVoltar?: boolean } | undefined;
  TelaAlterarInfoUser: { abrirMenuAoVoltar?: boolean } | undefined;
  TelaCadastroPet: { abrirMenuAoVoltar?: boolean } | undefined;
  TelaCadastroVacinas: { abrirMenuAoVoltar?: boolean } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppRoutes() {
  const { user, loading } = useContext(AuthContext);
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // A troca entre a pilha pública e a privada é reativa ao estado `user` do AuthContext,
  // sem necessidade de chamar navigation.reset manualmente no login ou logout.
  return (
    <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
      {user ? (
        // Usuário logado → mostra telas internas
        <>
          <Stack.Screen name="Dashboard" component={Dashboard} />
          <Stack.Screen name="TelaConfiguracao" component={TelaConfiguracao} />
          <Stack.Screen name="TelaAlterarInfoUser" component={TelaAlterarInfoUser} />
          <Stack.Screen name="TelaCadastroPet" component={TelaCadastroPet} />
          <Stack.Screen name="TelaCadastroVacinas" component={TelaCadastroVacinas} />
        </>
      ) : (
        // Usuário deslogado → apenas Login, Cadastro e EsqueciSenha
        <>
          <Stack.Screen name="Login" component={Login} />
          <Stack.Screen name="Cadastro" component={Cadastro} />
          <Stack.Screen name="EsqueciSenha" component={EsqueciSenha} />
        </>
      )}
    </Stack.Navigator>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    loadingContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: colors.bg,
    },
  });
}