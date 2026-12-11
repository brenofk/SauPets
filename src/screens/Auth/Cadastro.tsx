import React, { useState } from "react";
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
import { COLORS } from "../../estilos/cores";
import ModalFeedback, { TipoFeedback } from "../../components/ModalFeedback";

const CORES_FORCA = {
  fraca: COLORS.danger,
  media: COLORS.warning,
  forte: COLORS.primary,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const formatarTelefoneDdi = (valor: string): string => {
  const digitos = valor.replace(/\D/g, "").slice(0, 13);
  if (digitos.length === 0) return "";
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 4)} ${digitos.slice(4)}`;
};

function avaliarForcaSenha(senha: string) {
  const requisitos = [
    { texto: "Mínimo de 12 caracteres", valido: senha.length >= 12 },
    { texto: "1 letra maiúscula", valido: /[A-Z]/.test(senha) },
    { texto: "1 letra minúscula", valido: /[a-z]/.test(senha) },
    { texto: "1 número", valido: /\d/.test(senha) },
    { texto: "1 símbolo (qualquer caractere especial)", valido: /[^A-Za-z0-9\s]/.test(senha) },
  ];

  const cumpridos = requisitos.filter((r) => r.valido).length;

  let nivel: "fraca" | "media" | "forte" = "fraca";
  let label = "Senha fraca";

  if (cumpridos === requisitos.length) {
    nivel = "forte";
    label = "Senha forte";
  } else if (cumpridos >= 3) {
    nivel = "media";
    label = "Senha média";
  }

  return {
    requisitos,
    valido: cumpridos === requisitos.length,
    cor: CORES_FORCA[nivel],
    label,
    progresso: (cumpridos / requisitos.length) * 100,
  };
}

export default function Cadastro({ navigation }: any) {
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

  const analiseSenha = avaliarForcaSenha(senha);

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

    if (!EMAIL_REGEX.test(email.trim())) {
      setErro(true);
      setErroEmail("Email inválido");
      setMensagemErro("Email inválido");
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
        borderColor: COLORS.danger,
        backgroundColor: COLORS.dangerLight,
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
          <Feather name="heart" size={50} color={COLORS.primary} />
          <Text style={styles.appName}>SauPet</Text>
          <Text style={styles.brandSubtitle}>
            Cuidado veterinário na palma da sua mão
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Criar Conta</Text>
          <Text style={styles.subtitle}>Preencha os seus dados para começar</Text>

          <Text style={styles.label}>Nome completo</Text>
          <TextInput
            style={estiloInput(nome)}
            placeholder="Seu nome completo"
            placeholderTextColor={COLORS.textSecondary}
            value={nome}
            onChangeText={setNome}
          />

          <Text style={styles.label}>CPF</Text>
          <TextInput
            style={estiloInput(cpf)}
            placeholder="000.000.000-00"
            placeholderTextColor={COLORS.textSecondary}
            value={cpf}
            onChangeText={setCpf}
            keyboardType="numeric"
          />

          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={estiloInput(email, Boolean(erroEmail))}
            placeholder="seu@email.com"
            placeholderTextColor={COLORS.textSecondary}
            value={email}
            onChangeText={(texto) => {
              setEmail(texto);
              if (erroEmail) setErroEmail("");
            }}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {erroEmail ? <Text style={styles.fieldError}>{erroEmail}</Text> : null}

          <Text style={styles.label}>Telefone</Text>
          <TextInput
            style={estiloInput(telefone)}
            placeholder="(55) 44 444332211"
            placeholderTextColor={COLORS.textSecondary}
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
              placeholderTextColor={COLORS.textSecondary}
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
                color={COLORS.primary}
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
                    { color: req.valido ? CORES_FORCA.forte : COLORS.textSecondary },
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
              placeholderTextColor={COLORS.textSecondary}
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
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>

          {mensagemErro ? <Text style={styles.erro}>{mensagemErro}</Text> : null}

          <TouchableOpacity style={styles.button} onPress={handleCadastro} disabled={loading}>
            {loading ? (
              <ActivityIndicator color={COLORS.surface} />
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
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
    fontSize: 26,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  brandSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginTop: 2,
  },
  card: {
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 22,
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    marginBottom: 18,
    color: COLORS.textSecondary,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 12,
    backgroundColor: COLORS.bg,
    fontSize: 14,
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 6,
  },
  barFill: {
    height: "100%",
    borderRadius: 3,
  },
  strengthLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
  },
  checklistItem: {
    fontSize: 12,
    marginBottom: 2,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
    marginBottom: 16,
  },
  buttonText: {
    color: COLORS.surface,
    fontSize: 16,
    fontWeight: "600",
  },
  erro: {
    color: COLORS.danger,
    fontSize: 13,
    marginBottom: 10,
    textAlign: "center",
  },
  fieldError: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: "500",
    marginTop: -8,
    marginBottom: 10,
  },
  loginText: {
    textAlign: "center",
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  loginLink: {
    color: COLORS.primary,
    fontWeight: "600",
  },
});