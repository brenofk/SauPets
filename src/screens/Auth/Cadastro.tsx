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
import { Ionicons } from "@expo/vector-icons";
import { API_URL } from "../../config/config";
import ModalFeedback, { TipoFeedback } from "../../components/ModalFeedback";

const CORES_FORCA = {
  fraca: "#D32F2F",
  media: "#F57C00",
  forte: "#2E7D32",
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
    setMensagemErro("");

    if (!nome || !cpf || !email || !telefone || !senha || !confirmarSenha) {
      setErro(true);
      setMensagemErro("Todos os campos são obrigatórios.");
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
        body: JSON.stringify({ nome, cpf, email, telefone, senha }),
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

  const estiloInput = (campo: string) => {
    if (!erro) return styles.input;
    if (!campo) return { ...styles.input, borderColor: CORES_FORCA.fraca };
    return styles.input;
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#f9fdf9" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          <Text style={styles.title}>Criar Conta</Text>
          <Text style={styles.subtitle}>Preencha os seus dados para começar</Text>

          <TextInput
            style={estiloInput(nome)}
            placeholder="Seu nome completo"
            value={nome}
            onChangeText={setNome}
          />

          <TextInput
            style={estiloInput(cpf)}
            placeholder="000.000.000-00"
            value={cpf}
            onChangeText={setCpf}
            keyboardType="numeric"
          />

          <TextInput
            style={estiloInput(email)}
            placeholder="seu@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <TextInput
            style={estiloInput(telefone)}
            placeholder="(00) 00000-0000"
            value={telefone}
            onChangeText={setTelefone}
            keyboardType="phone-pad"
          />

          <View style={styles.passwordContainer}>
            <TextInput
              style={[estiloInput(senha), styles.passwordInput]}
              placeholder="Crie uma senha (mín. 12 caracteres)"
              secureTextEntry={!mostrarSenha}
              value={senha}
              onChangeText={setSenha}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setMostrarSenha(!mostrarSenha)}
            >
              <Ionicons name={mostrarSenha ? "eye-off" : "eye"} size={22} color="#666" />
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
                    { color: req.valido ? CORES_FORCA.forte : "#666" },
                  ]}
                >
                  {req.valido ? "✓" : "•"} {req.texto}
                </Text>
              ))}
            </View>
          )}

          <View style={styles.passwordContainer}>
            <TextInput
              style={[estiloInput(confirmarSenha), styles.passwordInput]}
              placeholder="Confirme sua senha"
              secureTextEntry={!mostrarConfirmarSenha}
              value={confirmarSenha}
              onChangeText={setConfirmarSenha}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setMostrarConfirmarSenha(!mostrarConfirmarSenha)}
            >
              <Ionicons name={mostrarConfirmarSenha ? "eye-off" : "eye"} size={22} color="#666" />
            </TouchableOpacity>
          </View>

          {mensagemErro ? <Text style={styles.erro}>{mensagemErro}</Text> : null}

          <TouchableOpacity style={styles.button} onPress={handleCadastro} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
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
  scrollContainer: { flexGrow: 1, justifyContent: "center" },
  container: { padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", textAlign: "center", marginBottom: 5 },
  subtitle: { textAlign: "center", marginBottom: 20, color: "#666" },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#fff",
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
    backgroundColor: "#e0e0e0",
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
    fontWeight: "bold",
    marginBottom: 4,
  },
  checklistItem: {
    fontSize: 12,
    marginBottom: 2,
  },
  button: {
    backgroundColor: "#4CAF50",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  buttonText: { color: "#fff", fontWeight: "bold" },
  erro: { color: CORES_FORCA.fraca, marginBottom: 10, textAlign: "center" },
  loginText: { marginTop: 15, textAlign: "center", color: "#333" },
  loginLink: { color: "#4CAF50", fontWeight: "bold" },
});