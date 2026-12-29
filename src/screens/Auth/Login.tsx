import React, { useState, useContext, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { AuthContext } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../routes/AppRoutes";
import { ThemeColors } from "../../estilos/cores";
import { BarraAcessibilidadeAuth } from "../../components/BarraAcessibilidadeAuth";
import { MensagemErroCampo } from "../../components/MensagemErroCampo";

type LoginScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  "Login"
>;

export default function Login() {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const { signIn } = useContext(AuthContext);
  const { colors, fontScale } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [senhaError, setSenhaError] = useState("");
  const [loginError, setLoginError] = useState("");

  const [fontsLoaded] = useFonts({
    Feather: require("@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Feather.ttf"),
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const handleLogin = async () => {
    let valid = true;
    setEmailError("");
    setSenhaError("");
    setLoginError("");

    if (email.trim() === "") {
      setEmailError("O email é obrigatório");
      valid = false;
    }

    if (senha.trim() === "") {
      setSenhaError("A senha é obrigatória");
      valid = false;
    }

    if (!valid) return;

    try {
      setLoading(true);
      await signIn(email.trim(), senha);
    } catch (error: any) {
      console.error("Erro ao fazer login:", error);
      setLoginError(error.message || "Falha de conexão com o servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoContainer}>
        <Feather name="heart" size={50} color={colors.primary} />
        <Text style={styles.appName}>SauPet</Text>
        <Text style={styles.subtitle}>
          Cuidado veterinário na palma da sua mão
        </Text>
      </View>

      <View style={styles.card}>
        <BarraAcessibilidadeAuth />
        <Text style={styles.title}>Entrar</Text>
        <Text style={styles.description}>
          Acesse sua conta para cuidar dos seus pets
        </Text>

        <View style={[styles.inputContainer, emailError ? styles.inputContainerError : null]}>
          <Feather name="mail" size={20} color={colors.textSecondary} style={styles.icon} />
          <TextInput
            style={styles.input}
            placeholder="seu@email.com"
            placeholderTextColor={colors.textSecondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
        <MensagemErroCampo mensagem={emailError} style={styles.fieldErrorSpacing} />

        <View style={[styles.inputContainer, senhaError ? styles.inputContainerError : null]}>
          <Feather name="lock" size={20} color={colors.textSecondary} style={styles.icon} />
          <TextInput
            style={styles.input}
            placeholder="Sua senha"
            placeholderTextColor={colors.textSecondary}
            secureTextEntry={!showPassword}
            value={senha}
            onChangeText={setSenha}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <Feather
              name={showPassword ? "eye-off" : "eye"}
              size={20}
              color={colors.primary}
              style={{ marginRight: 8 }}
            />
          </TouchableOpacity>
        </View>
        <MensagemErroCampo mensagem={senhaError} style={styles.fieldErrorSpacing} />

        <MensagemErroCampo mensagem={loginError} />

        <TouchableOpacity onPress={() => navigation.navigate("EsqueciSenha")}>
          <Text style={styles.forgotText}>Esqueceu sua senha?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Entrar</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.registerText}>
          Não tem uma conta?{" "}
          <Text
            style={styles.registerLink}
            onPress={() => navigation.navigate("Cadastro")}
          >
            Cadastre-se
          </Text>
        </Text>
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    scrollContainer: {
      flexGrow: 1,
      justifyContent: "center",
      padding: 20,
      paddingVertical: 24,
    },
    loaderContainer: {
      flex: 1,
      backgroundColor: colors.bg,
      justifyContent: "center",
      alignItems: "center",
    },
    logoContainer: { alignItems: "center", marginBottom: 30 },
    appName: { fontSize: fs(26), fontWeight: "bold", color: colors.textPrimary, marginTop: 10 },
    subtitle: { fontSize: fs(14), color: colors.textSecondary, textAlign: "center" },
    card: {
      width: "100%",
      maxWidth: 460,
      alignSelf: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 22,
      borderRadius: 16,
      shadowColor: "#0F172A",
      shadowOpacity: 0.05,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 8,
      elevation: 3,
    },
    title: {
      fontSize: fs(20),
      fontWeight: "600",
      marginBottom: 4,
      textAlign: "center",
      color: colors.textPrimary,
    },
    description: {
      fontSize: fs(14),
      color: colors.textSecondary,
      marginBottom: 16,
      textAlign: "center",
    },
    inputContainer: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      borderRadius: 12,
      marginBottom: 12,
      paddingHorizontal: 10,
    },
    icon: { marginRight: 8 },
    input: { flex: 1, paddingVertical: 10, fontSize: fs(14), color: colors.textPrimary },
    forgotText: {
      color: colors.primary,
      fontSize: fs(13),
      textAlign: "right",
      marginBottom: 16,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 13,
      alignItems: "center",
      marginBottom: 16,
    },
    buttonText: { color: "#FFFFFF", fontSize: fs(16), fontWeight: "600" },
    registerText: { fontSize: fs(14), textAlign: "center", color: colors.textSecondary },
    registerLink: { color: colors.primary, fontWeight: "600" },
    inputContainerError: {
      borderColor: colors.danger,
      borderWidth: 1.5,
    },
    fieldErrorSpacing: {
      marginTop: -6,
    },
  });
}