import React, { useState, useContext } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { AuthContext } from "../../contexts/AuthContext";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../routes/AppRoutes";
import { API_URL } from '../../config/config';
import { COLORS } from '../../estilos/cores';

type LoginScreenNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  "Login"
>;

export default function Login() {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const { signIn } = useContext(AuthContext);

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
        <ActivityIndicator size="large" color={COLORS.primary} />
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
      await signIn(email, senha);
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
      <View style={styles.logoContainer}>
        <Feather name="heart" size={50} color={COLORS.primary} />
        <Text style={styles.appName}>SauPet</Text>
        <Text style={styles.subtitle}>
          Cuidado veterinário na palma da sua mão
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Entrar</Text>
        <Text style={styles.description}>
          Acesse sua conta para cuidar dos seus pets
        </Text>

        <View style={[styles.inputContainer, emailError ? { borderColor: COLORS.danger } : null]}>
          <Feather name="mail" size={20} color={COLORS.textSecondary} style={styles.icon} />
          <TextInput
            style={styles.input}
            placeholder="seu@email.com"
            placeholderTextColor={COLORS.textSecondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
        {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

        <View style={[styles.inputContainer, senhaError ? { borderColor: COLORS.danger } : null]}>
          <Feather name="lock" size={20} color={COLORS.textSecondary} style={styles.icon} />
          <TextInput
            style={styles.input}
            placeholder="Sua senha"
            placeholderTextColor={COLORS.textSecondary}
            secureTextEntry={!showPassword}
            value={senha}
            onChangeText={setSenha}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <Feather
              name={showPassword ? "eye-off" : "eye"}
              size={20}
              color={COLORS.primary}
              style={{ marginRight: 8 }}
            />
          </TouchableOpacity>
        </View>
        {senhaError ? <Text style={styles.errorText}>{senhaError}</Text> : null}

        {loginError ? <Text style={styles.errorText}>{loginError}</Text> : null}

        <TouchableOpacity>
          <Text style={styles.forgotText}>Esqueceu sua senha?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.button}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.surface} />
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: "center",
    padding: 20,
  },
  loaderContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: "center",
    alignItems: "center",
  },
  logoContainer: { alignItems: "center", marginBottom: 30 },
  appName: { fontSize: 26, fontWeight: "bold", color: COLORS.textPrimary, marginTop: 10 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: "center" },
  card: {
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
    borderRadius: 16,
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 4,
    textAlign: "center",
    color: COLORS.textPrimary,
  },
  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 16,
    textAlign: "center",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    marginBottom: 12,
    paddingHorizontal: 10,
  },
  icon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 10, fontSize: 14, color: COLORS.textPrimary },
  forgotText: {
    color: COLORS.primary,
    fontSize: 13,
    textAlign: "right",
    marginBottom: 16,
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginBottom: 16,
  },
  buttonText: { color: COLORS.surface, fontSize: 16, fontWeight: "600" },
  registerText: { fontSize: 14, textAlign: "center", color: COLORS.textSecondary },
  registerLink: { color: COLORS.primary, fontWeight: "600" },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginBottom: 8,
    marginLeft: 4,
    textAlign: "center",
  },
});