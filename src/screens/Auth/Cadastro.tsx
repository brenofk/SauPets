import React, { useMemo, useState } from "react";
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
import { Ionicons, Feather } from "@expo/vector-icons";
import { API_URL } from "../../config/config";
import { ThemeColors } from "../../estilos/cores";
import { useTheme } from "../../contexts/ThemeContext";
import ModalFeedback, { TipoFeedback } from "../../components/ModalFeedback";
import { BarraAcessibilidadeAuth } from "../../components/BarraAcessibilidadeAuth";
import { MensagemErroCampo } from "../../components/MensagemErroCampo";
import { formatarTelefoneDdi } from "../../utils/formatadores";
import {
  avaliarForcaSenha,
  validarCpf,
  validarEmail,
  validarTelefone,
} from "../../utils/validacoes";

export default function Cadastro({ navigation }: any) {
  const { colors, fontScale } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [erro, setErro] = useState(false);
  const [erroEmail, setErroEmail] = useState("");
  const [mensagemErro, setMensagemErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    visible: boolean;
    tipo: TipoFeedback;
    titulo: string;
    mensagem: string;
    navegarLogin?: boolean;
  }>({
    visible: false,
    tipo: "sucesso",
    titulo: "",
    mensagem: "",
  });

  const analiseSenha = avaliarForcaSenha(senha, colors);

  const handleCadastro = async () => {
    setErro(false);
    setErroEmail("");
    setMensagemErro("");

    const telefoneNumerico = telefone.replace(/\D/g, "");

    if (!nome.trim() || !cpf.trim() || !email.trim() || !telefoneNumerico || !senha || !confirmarSenha) {
      setErro(true);
      setMensagemErro("Todos os campos são obrigatórios.");
      return;
    }

    if (!validarEmail(email)) {
      setErro(true);
      setErroEmail("Email inválido");
      setMensagemErro("Email inválido");
      return;
    }

    if (!validarCpf(cpf)) {
      setErro(true);
      setMensagemErro("CPF inválido. Verifique os 11 dígitos.");
      return;
    }

    if (!validarTelefone(telefone)) {
      setErro(true);
      setMensagemErro("Telefone inválido. Informe DDD e número (10 a 13 dígitos).");
      return;
    }

    if (!analiseSenha.valido) {
      setErro(true);
      setMensagemErro("A senha ainda não atende a todos os requisitos.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro(true);
      setMensagemErro("As senhas não coincidem.");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/usuarios`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nome.trim(),
          cpf: cpf.trim(),
          email: email.trim(),
          telefone: telefoneNumerico,
          senha,
        }),
      });

      if (response.ok) {
        await response.json();
        setNome("");
        setCpf("");
        setEmail("");
        setTelefone("");
        setSenha("");
        setConfirmarSenha("");
        setFeedback({
          visible: true,
          tipo: "sucesso",
          titulo: "Sucesso!",
          mensagem: "Usuário cadastrado com sucesso!",
          navegarLogin: true,
        });
      } else {
        const errorData = await response.json();
        setErro(true);
        setMensagemErro(errorData.error || "Falha ao cadastrar usuário.");
      }
    } catch (error) {
      console.error(error);
      setFeedback({
        visible: true,
        tipo: "erro",
        titulo: "Erro de conexão",
        mensagem: "Não foi possível conectar ao servidor.",
      });
    } finally {
      setLoading(false);
    }
  };

  const estiloInput = (campo: string, temErroEspecifico = false) => {
    if (temErroEspecifico || (erro && !campo.trim())) {
      return {
        ...styles.input,
        borderColor: colors.danger,
        borderWidth: 1.5,
      };
    }
    return styles.input;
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
          <Text style={styles.title}>Criar Conta</Text>
          <Text style={styles.subtitle}>Preencha os seus dados para começar</Text>

          <Text style={styles.label}>Nome completo</Text>
          <TextInput
            style={estiloInput(nome)}
            placeholder="Seu nome completo"
            placeholderTextColor={colors.textSecondary}
            value={nome}
            onChangeText={setNome}
          />

          <Text style={styles.label}>CPF</Text>
          <TextInput
            style={estiloInput(cpf)}
            placeholder="000.000.000-00"
            placeholderTextColor={colors.textSecondary}
            value={cpf}
            onChangeText={setCpf}
            keyboardType="numeric"
          />

          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={estiloInput(email, Boolean(erroEmail))}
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
          <MensagemErroCampo mensagem={erroEmail} style={{ marginTop: -6 }} />

          <Text style={styles.label}>Telefone</Text>
          <TextInput
            style={estiloInput(telefone)}
            placeholder="(55) 44 444332211"
            placeholderTextColor={colors.textSecondary}
            value={telefone}
            onChangeText={(texto) => setTelefone(formatarTelefoneDdi(texto))}
            keyboardType="numeric"
            maxLength={18}
          />

          <Text style={styles.label}>Senha</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={[estiloInput(senha), styles.passwordInput]}
              placeholder="Crie uma senha (mín. 12 caracteres)"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry={!mostrarSenha}
              value={senha}
              onChangeText={setSenha}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setMostrarSenha(!mostrarSenha)}
            >
              <Ionicons
                name={mostrarSenha ? "eye-off" : "eye"}
                size={20}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>

          {senha.length > 0 && (
            <View style={styles.feedbackContainer}>
              <View style={styles.barBackground}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${analiseSenha.progresso}%`, backgroundColor: analiseSenha.cor },
                  ]}
                />
              </View>
              <Text style={[styles.strengthLabel, { color: analiseSenha.cor }]}>
                {analiseSenha.label}
              </Text>
              {analiseSenha.requisitos.map((req, index) => (
                <Text
                  key={index}
                  style={[
                    styles.checklistItem,
                    { color: req.valido ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {req.valido ? "✓" : "•"} {req.texto}
                </Text>
              ))}
            </View>
          )}

          <Text style={styles.label}>Confirmar senha</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={[estiloInput(confirmarSenha), styles.passwordInput]}
              placeholder="Confirme sua senha"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry={!mostrarConfirmarSenha}
              value={confirmarSenha}
              onChangeText={setConfirmarSenha}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setMostrarConfirmarSenha(!mostrarConfirmarSenha)}
            >
              <Ionicons
                name={mostrarConfirmarSenha ? "eye-off" : "eye"}
                size={20}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>

          <MensagemErroCampo mensagem={mensagemErro} />

          <TouchableOpacity style={styles.button} onPress={handleCadastro} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Criar Conta</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.loginText}>
            Já tem uma conta?{" "}
            <Text style={styles.loginLink} onPress={() => navigation.navigate("Login")}>
              Entrar
            </Text>
          </Text>
        </View>
      </ScrollView>

      <ModalFeedback
        visible={feedback.visible}
        tipo={feedback.tipo}
        titulo={feedback.titulo}
        mensagem={feedback.mensagem}
        onFechar={() => {
          const deveNavegar = feedback.navegarLogin;
          setFeedback((prev) => ({ ...prev, visible: false }));
          if (deveNavegar) {
            navigation.navigate("Login");
          }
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
      paddingVertical: 32,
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
    subtitle: {
      fontSize: fs(14),
      textAlign: "center",
      marginBottom: 18,
      color: colors.textSecondary,
    },
    label: {
      fontSize: fs(13),
      fontWeight: "600",
      color: colors.textPrimary,
      marginBottom: 6,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 11,
      marginBottom: 12,
      backgroundColor: colors.bg,
      fontSize: fs(14),
      color: colors.textPrimary,
    },
    passwordContainer: {
      flexDirection: "row",
      alignItems: "center",
      position: "relative",
    },
    passwordInput: {
      flex: 1,
      paddingRight: 45,
    },
    eyeButton: {
      position: "absolute",
      right: 12,
      top: 12,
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
      marginBottom: 2,
    },
    button: {
      backgroundColor: colors.primary,
      paddingVertical: 13,
      borderRadius: 12,
      alignItems: "center",
      marginTop: 6,
      marginBottom: 16,
    },
    buttonText: {
      color: "#FFFFFF",
      fontSize: fs(16),
      fontWeight: "600",
    },
    erro: {
      color: colors.danger,
      fontSize: fs(13),
      marginBottom: 10,
      textAlign: "center",
    },
    fieldError: {
      color: colors.danger,
      fontSize: fs(12),
      fontWeight: "500",
      marginTop: -8,
      marginBottom: 10,
    },
    loginText: {
      textAlign: "center",
      fontSize: fs(14),
      color: colors.textSecondary,
    },
    loginLink: {
      color: colors.primary,
      fontWeight: "600",
    },
  });
}