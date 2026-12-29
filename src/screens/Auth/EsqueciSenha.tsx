import React, { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputKeyPressEventData,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { API_URL } from "../../config/config";
import { useTheme } from "../../contexts/ThemeContext";
import { ThemeColors } from "../../estilos/cores";
import { RootStackParamList } from "../../routes/AppRoutes";
import { BarraAcessibilidadeAuth } from "../../components/BarraAcessibilidadeAuth";
import { MensagemErroCampo } from "../../components/MensagemErroCampo";
import ModalFeedback from "../../components/ModalFeedback";
import { avaliarForcaSenha, validarEmail } from "../../utils/validacoes";

type EsqueciSenhaNavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  "EsqueciSenha"
>;

const TOTAL_DIGITOS = 6;

export default function EsqueciSenha() {
  const navigation = useNavigation<EsqueciSenhaNavigationProp>();
  const { colors, fontScale } = useTheme();
  const styles = useMemo(
    () => createStyles(colors, fontScale),
    [colors, fontScale]
  );

  const [etapa, setEtapa] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [erroEmail, setErroEmail] = useState("");
  const [mensagemInfo, setMensagemInfo] = useState("");
  const [loadingEnvio, setLoadingEnvio] = useState(false);

  const [digitos, setDigitos] = useState<string[]>(
    Array(TOTAL_DIGITOS).fill("")
  );
  const [erroCodigo, setErroCodigo] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState("");
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [erroNovaSenha, setErroNovaSenha] = useState("");
  const [erroConfirmarSenha, setErroConfirmarSenha] = useState("");
  const [erroGeral, setErroGeral] = useState("");
  const [loadingRedefinir, setLoadingRedefinir] = useState(false);
  const [modalSucessoVisible, setModalSucessoVisible] = useState(false);

  const inputRefs = useRef<Array<TextInput | null>>([]);
  const analiseSenha = avaliarForcaSenha(novaSenha, colors);

  const solicitarCodigo = async (reenviando = false) => {
    setErroEmail("");
    setErroGeral("");

    if (!validarEmail(email)) {
      setErroEmail("Informe um e-mail válido.");
      if (reenviando) setEtapa(1);
      return;
    }

    setLoadingEnvio(true);
    try {
      const response = await fetch(`${API_URL}/esqueci-senha`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg =
          data.error || "Não foi possível enviar o código. Tente novamente.";
        if (reenviando) {
          setErroGeral(msg);
        } else {
          setErroEmail(msg);
        }
        return;
      }

      setMensagemInfo(
        data.message ||
          "Se o e-mail estiver cadastrado, enviaremos um código de 6 dígitos para redefinir sua senha."
      );
      setDigitos(Array(TOTAL_DIGITOS).fill(""));
      setErroCodigo("");
      setEtapa(2);
    } catch {
      const msg = "Falha de conexão com o servidor.";
      if (reenviando) {
        setErroGeral(msg);
      } else {
        setErroEmail(msg);
      }
    } finally {
      setLoadingEnvio(false);
    }
  };

  const handleDigitoChange = (texto: string, index: number) => {
    const apenasNumeros = texto.replace(/\D/g, "");
    if (erroCodigo) setErroCodigo("");
    if (erroGeral) setErroGeral("");

    // Suporte a colar os 6 dígitos de uma só vez
    if (apenasNumeros.length > 1) {
      const novos = Array(TOTAL_DIGITOS).fill("");
      const fatia = apenasNumeros.slice(0, TOTAL_DIGITOS).split("");
      fatia.forEach((char, idx) => {
        novos[idx] = char;
      });
      setDigitos(novos);
      const proximoIndice = Math.min(fatia.length, TOTAL_DIGITOS - 1);
      inputRefs.current[proximoIndice]?.focus();
      return;
    }

    const novos = [...digitos];
    novos[index] = apenasNumeros;
    setDigitos(novos);

    if (apenasNumeros && index < TOTAL_DIGITOS - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitoKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number
  ) => {
    if (e.nativeEvent.key === "Backspace" && !digitos[index] && index > 0) {
      const novos = [...digitos];
      novos[index - 1] = "";
      setDigitos(novos);
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleRedefinirSenha = async () => {
    setErroCodigo("");
    setErroNovaSenha("");
    setErroConfirmarSenha("");
    setErroGeral("");

    const codigo = digitos.join("");
    let valido = true;

    if (!/^\d{6}$/.test(codigo)) {
      setErroCodigo("Informe os 6 dígitos do código enviado por e-mail.");
      valido = false;
    }

    if (!analiseSenha.valido) {
      setErroNovaSenha("A nova senha ainda não atende a todos os requisitos.");
      valido = false;
    }

    if (novaSenha !== confirmarNovaSenha || !confirmarNovaSenha) {
      setErroConfirmarSenha("As senhas não coincidem.");
      valido = false;
    }

    if (!valido) return;

    setLoadingRedefinir(true);
    try {
      const response = await fetch(`${API_URL}/redefinir-senha`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          codigo,
          novaSenha,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const msg = data.error || "Não foi possível redefinir a senha.";
        const msgLower = msg.toLowerCase();
        if (response.status === 400 && msgLower.includes("código")) {
          setErroCodigo(msg);
        } else if (
          response.status === 400 &&
          (msgLower.includes("senha atual") || msgLower.includes("nova senha"))
        ) {
          setErroNovaSenha(msg);
        } else {
          setErroGeral(msg);
        }
        return;
      }

      setModalSucessoVisible(true);
    } catch {
      setErroGeral("Falha de conexão com o servidor.");
    } finally {
      setLoadingRedefinir(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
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
          <Text style={styles.brandSubtitle}>
            Cuidado veterinário na palma da sua mão
          </Text>
        </View>

        <View style={styles.card}>
          <BarraAcessibilidadeAuth />

          {etapa === 1 ? (
            <>
              <Text style={styles.title}>Redefinir senha</Text>
              <Text style={styles.description}>
                Digite o e-mail cadastrado para receber o código de 6 dígitos.
              </Text>

              <Text style={styles.label}>E-mail</Text>
              <View
                style={[
                  styles.inputContainer,
                  erroEmail ? styles.inputContainerError : null,
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={colors.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="seu@email.com"
                  placeholderTextColor={colors.textSecondary}
                  value={email}
                  onChangeText={(texto) => {
                    setEmail(texto);
                    if (erroEmail) setErroEmail("");
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              <MensagemErroCampo
                mensagem={erroEmail}
                style={styles.fieldErrorSpacing}
              />

              <TouchableOpacity
                style={styles.button}
                onPress={() => solicitarCodigo(false)}
                disabled={loadingEnvio}
              >
                {loadingEnvio ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>Enviar código</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.title}>Nova senha</Text>
              <Text style={styles.description}>
                Insira o código de 6 dígitos enviado por e-mail e sua nova
                senha.
              </Text>

              {mensagemInfo ? (
                <View style={styles.infoBanner}>
                  <Ionicons
                    name="mail-unread-outline"
                    size={Math.round(16 * fontScale)}
                    color={colors.primary}
                    style={{ marginTop: 2 }}
                  />
                  <Text style={styles.infoBannerText}>{mensagemInfo}</Text>
                </View>
              ) : null}

              <Text style={styles.label}>Código de verificação</Text>
              <View style={styles.codeRow}>
                {digitos.map((digito, index) => (
                  <TextInput
                    key={index}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    style={[
                      styles.codeBox,
                      digito ? styles.codeBoxFilled : null,
                      erroCodigo ? styles.codeBoxError : null,
                    ]}
                    value={digito}
                    onChangeText={(texto) => handleDigitoChange(texto, index)}
                    onKeyPress={(e) => handleDigitoKeyPress(e, index)}
                    keyboardType="number-pad"
                    maxLength={TOTAL_DIGITOS}
                    textAlign="center"
                    accessibilityLabel={`Dígito ${index + 1} do código`}
                    selectTextOnFocus
                  />
                ))}
              </View>
              <MensagemErroCampo
                mensagem={erroCodigo}
                style={styles.fieldErrorSpacing}
              />

              <Text style={styles.label}>Nova senha (mín. 12 caracteres)</Text>
              <View
                style={[
                  styles.inputContainer,
                  erroNovaSenha ? styles.inputContainerError : null,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={colors.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Crie uma senha (mín. 12 caracteres)"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!mostrarNovaSenha}
                  value={novaSenha}
                  onChangeText={(texto) => {
                    setNovaSenha(texto);
                    if (erroNovaSenha) setErroNovaSenha("");
                    if (erroGeral) setErroGeral("");
                  }}
                />
                <TouchableOpacity
                  onPress={() => setMostrarNovaSenha(!mostrarNovaSenha)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    mostrarNovaSenha ? "Ocultar senha" : "Mostrar senha"
                  }
                >
                  <Ionicons
                    name={mostrarNovaSenha ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={colors.primary}
                  />
                </TouchableOpacity>
              </View>
              <MensagemErroCampo
                mensagem={erroNovaSenha}
                style={styles.fieldErrorSpacing}
              />

              {novaSenha.length > 0 && (
                <View style={styles.feedbackContainer}>
                  <View style={styles.barBackground}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${analiseSenha.progresso}%`,
                          backgroundColor: analiseSenha.cor,
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[styles.strengthLabel, { color: analiseSenha.cor }]}
                  >
                    {analiseSenha.label}
                  </Text>
                  {analiseSenha.requisitos.map((req, index) => (
                    <Text
                      key={index}
                      style={[
                        styles.checklistItem,
                        {
                          color: req.valido
                            ? colors.primary
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {req.valido ? "✓" : "•"} {req.texto}
                    </Text>
                  ))}
                </View>
              )}

              <Text style={styles.label}>Confirmar nova senha</Text>
              <View
                style={[
                  styles.inputContainer,
                  erroConfirmarSenha ? styles.inputContainerError : null,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={20}
                  color={colors.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Confirme sua nova senha"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!mostrarConfirmarSenha}
                  value={confirmarNovaSenha}
                  onChangeText={(texto) => {
                    setConfirmarNovaSenha(texto);
                    if (erroConfirmarSenha) setErroConfirmarSenha("");
                    if (erroGeral) setErroGeral("");
                  }}
                />
                <TouchableOpacity
                  onPress={() =>
                    setMostrarConfirmarSenha(!mostrarConfirmarSenha)
                  }
                  accessibilityRole="button"
                  accessibilityLabel={
                    mostrarConfirmarSenha ? "Ocultar senha" : "Mostrar senha"
                  }
                >
                  <Ionicons
                    name={
                      mostrarConfirmarSenha ? "eye-off-outline" : "eye-outline"
                    }
                    size={20}
                    color={colors.primary}
                  />
                </TouchableOpacity>
              </View>
              <MensagemErroCampo
                mensagem={erroConfirmarSenha}
                style={styles.fieldErrorSpacing}
              />

              <MensagemErroCampo mensagem={erroGeral} />

              <TouchableOpacity
                style={styles.button}
                onPress={handleRedefinirSenha}
                disabled={loadingRedefinir}
              >
                {loadingRedefinir ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>Redefinir senha</Text>
                )}
              </TouchableOpacity>

              <View style={styles.secondaryLinksRow}>
                <TouchableOpacity
                  onPress={() => solicitarCodigo(true)}
                  disabled={loadingEnvio || loadingRedefinir}
                >
                  <Text style={styles.linkText}>
                    {loadingEnvio ? "Reenviando..." : "Reenviar código"}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          <TouchableOpacity
            onPress={() => navigation.navigate("Login")}
            style={styles.backLoginButton}
          >
            <Text style={styles.linkText}>Voltar para o login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <ModalFeedback
        visible={modalSucessoVisible}
        tipo="sucesso"
        titulo="Sucesso!"
        mensagem="Senha redefinida com sucesso!"
        textoBotaoConfirmar="Ir para o login"
        onFechar={() => {
          setModalSucessoVisible(false);
          navigation.navigate("Login");
        }}
      />
    </KeyboardAvoidingView>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);

  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.bg,
    },
    scrollContainer: {
      flexGrow: 1,
      justifyContent: "center",
      padding: 20,
      paddingVertical: 24,
    },
    logoContainer: {
      alignItems: "center",
      marginBottom: 24,
    },
    appName: {
      fontSize: fs(26),
      fontWeight: "700",
      color: colors.textPrimary,
      marginTop: 8,
    },
    brandSubtitle: {
      fontSize: fs(14),
      color: colors.textSecondary,
      textAlign: "center",
      marginTop: 2,
    },
    card: {
      width: "100%",
      maxWidth: 460,
      alignSelf: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 22,
      shadowColor: "#0F172A",
      shadowOpacity: 0.05,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 8,
      elevation: 3,
    },
    title: {
      fontSize: fs(20),
      fontWeight: "700",
      textAlign: "center",
      color: colors.textPrimary,
      marginBottom: 4,
    },
    description: {
      fontSize: fs(14),
      lineHeight: fs(20),
      textAlign: "center",
      marginBottom: 18,
      color: colors.textSecondary,
    },
    infoBanner: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      backgroundColor: colors.primaryLight,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 12,
      marginBottom: 16,
    },
    infoBannerText: {
      flex: 1,
      fontSize: fs(12),
      lineHeight: fs(17),
      color: colors.textPrimary,
    },
    label: {
      fontSize: fs(13),
      fontWeight: "600",
      color: colors.textPrimary,
      marginBottom: 6,
    },
    inputContainer: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      borderRadius: 12,
      marginBottom: 12,
      paddingHorizontal: 12,
    },
    inputContainerError: {
      borderColor: colors.danger,
      borderWidth: 1.5,
    },
    inputIcon: {
      marginRight: 8,
    },
    input: {
      flex: 1,
      paddingVertical: 11,
      fontSize: fs(14),
      color: colors.textPrimary,
      ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
    },
    fieldErrorSpacing: {
      marginTop: -6,
    },
    codeRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 6,
      marginBottom: 12,
    },
    codeBox: {
      flex: 1,
      minWidth: 0,
      height: Math.round(48 * fontScale),
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      borderRadius: 10,
      paddingHorizontal: 0,
      paddingVertical: 0,
      textAlign: "center",
      textAlignVertical: "center",
      includeFontPadding: false,
      fontSize: fs(18),
      fontWeight: "700",
      color: colors.textPrimary,
      ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
    },
    codeBoxFilled: {
      borderColor: colors.primary,
    },
    codeBoxError: {
      borderColor: colors.danger,
      borderWidth: 1.5,
    },
    feedbackContainer: {
      marginBottom: 12,
      paddingHorizontal: 4,
    },
    barBackground: {
      height: 6,
      backgroundColor: colors.border,
      borderRadius: 3,
      overflow: "hidden",
      marginBottom: 6,
    },
    barFill: {
      height: "100%",
      borderRadius: 3,
    },
    strengthLabel: {
      fontSize: fs(12),
      fontWeight: "700",
      marginBottom: 4,
    },
    checklistItem: {
      fontSize: fs(12),
      lineHeight: fs(17),
      marginBottom: 2,
    },
    button: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 13,
      alignItems: "center",
      marginTop: 4,
      marginBottom: 14,
    },
    buttonText: {
      color: "#FFFFFF",
      fontSize: fs(16),
      fontWeight: "600",
    },
    secondaryLinksRow: {
      alignItems: "center",
      marginBottom: 10,
    },
    backLoginButton: {
      alignItems: "center",
      paddingVertical: 4,
    },
    linkText: {
      color: colors.primary,
      fontSize: fs(14),
      fontWeight: "600",
    },
  });
}
