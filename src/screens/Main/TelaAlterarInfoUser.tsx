// src/screens/Main/TelaAlterarInfoUser.tsx
import React, { useEffect, useState } from "react";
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
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../contexts/AuthContext";
import { useNavigation } from "@react-navigation/native";
import { RootStackParamList } from "../../routes/AppRoutes";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { API_URL } from "../../config/config";
import { COLORS } from "../../estilos/cores";
import ModalSucesso from "../../components/ModalSucesso";
import { LayoutPrincipal } from "../../components/LayoutPrincipal";
import { SeletorFoto } from "../../components/SeletorFoto";
import { fazerUploadFoto } from "../../utils/uploadFoto";

type NavigationProps = NativeStackNavigationProp<RootStackParamList>;

const CORES_FORCA = {
  fraca: COLORS.danger,
  media: COLORS.warning,
  forte: COLORS.primary,
};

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
    {
      texto: "1 símbolo (qualquer caractere especial)",
      valido: /[^A-Za-z0-9\s]/.test(senha),
    },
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

export default function TelaAlterarInfoUser() {
  const navigation = useNavigation<NavigationProps>();
  const { user, updateUser, authFetch } = useAuth();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cpf, setCpf] = useState("");
  const [fotoUrlAtual, setFotoUrlAtual] = useState<string | null>(null);
  const [imagemSelecionada, setImagemSelecionada] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [fotoRemovida, setFotoRemovida] = useState(false);

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState(false);
  const [mensagemErro, setMensagemErro] = useState("");
  const [loading, setLoading] = useState(false);
  const [modalSucessoVisible, setModalSucessoVisible] = useState(false);

  const analiseSenha = avaliarForcaSenha(senha);

  // Carrega os dados do usuário
  useEffect(() => {
    if (!user?.id) return;

    authFetch(`${API_URL}/usuarios/${user.id}`)
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) return null;
        if (!res.ok) throw new Error("Erro ao carregar usuário");
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setNome(data.nome || "");
        setEmail(data.email || "");
        setTelefone(formatarTelefoneDdi(data.telefone || ""));
        setCpf(data.cpf || "");
        setFotoUrlAtual(data.foto_url || null);
      })
      .catch(() => {
        setErro(true);
        setMensagemErro("Não foi possível carregar seus dados.");
      });
  }, [user, authFetch]);

  // Atualiza as informações do usuário
  const handleSalvar = async () => {
    setErro(false);
    setMensagemErro("");

    const telefoneNumerico = telefone.replace(/\D/g, "");

    if (!nome.trim() || !email.trim() || !telefoneNumerico || !cpf.trim()) {
      setErro(true);
      setMensagemErro("Nome, e-mail, telefone e CPF são obrigatórios.");
      return;
    }

    if (senha.length > 0 && !analiseSenha.valido) {
      setErro(true);
      setMensagemErro(
        "A nova senha deve ter no mínimo 12 caracteres, incluindo maiúscula, minúscula, número e símbolo."
      );
      return;
    }

    try {
      setLoading(true);

      let fotoUrlFinal: string | null | undefined = undefined;
      if (imagemSelecionada) {
        fotoUrlFinal = await fazerUploadFoto(imagemSelecionada, authFetch);
      } else if (fotoRemovida) {
        fotoUrlFinal = null;
      }

      const payload: Record<string, string | null> = {
        nome: nome.trim(),
        email: email.trim(),
        telefone: telefoneNumerico,
        cpf: cpf.trim(),
      };

      if (senha.length > 0) {
        payload.senha = senha;
      }

      if (fotoUrlFinal !== undefined) {
        payload.foto_url = fotoUrlFinal;
      }

      const response = await authFetch(`${API_URL}/usuarios/${user?.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.status === 401 || response.status === 403) return;

      if (response.ok) {
        const updatedData = await response.json().catch(() => ({}));
        const novaFotoUrl =
          fotoUrlFinal !== undefined
            ? fotoUrlFinal
            : updatedData.foto_url ?? fotoUrlAtual;
        await updateUser({
          name: nome.trim(),
          email: email.trim(),
          telefone: telefoneNumerico,
          cpf: updatedData.cpf || cpf.trim(),
          foto_url: novaFotoUrl,
        });
        setFotoUrlAtual(novaFotoUrl);
        setImagemSelecionada(null);
        setFotoRemovida(false);
        setModalSucessoVisible(true);
      } else {
        const errorData = await response.json().catch(() => ({}));
        setErro(true);
        setMensagemErro(
          errorData.error || "Não foi possível atualizar as informações."
        );
      }
    } catch (error: any) {
      console.error(error);
      setErro(true);
      setMensagemErro(error?.message || "Erro de conexão com o servidor.");
    } finally {
      setLoading(false);
    }
  };

  const handleVoltar = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("TelaConfiguracao");
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <LayoutPrincipal
        telaAtiva="configuracoes"
        renderHeader={({ isDesktop, openMenu }) => (
          <View style={styles.header}>
            <TouchableOpacity style={styles.iconButton} onPress={handleVoltar}>
              <Ionicons
                name="arrow-back"
                size={22}
                color={COLORS.textPrimary}
              />
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.titulo}>Alterar Informações</Text>
              <Text style={styles.subtitulo}>
                Atualize seus dados cadastrais ou sua senha
              </Text>
            </View>
            {!isDesktop && (
              <TouchableOpacity style={styles.iconButton} onPress={openMenu}>
                <Ionicons
                  name="menu-outline"
                  size={26}
                  color={COLORS.textPrimary}
                />
              </TouchableOpacity>
            )}
          </View>
        )}
      >
        <View style={styles.card}>
          <SeletorFoto
            label="Foto de perfil"
            imagemUri={
              imagemSelecionada?.uri ?? (fotoRemovida ? null : fotoUrlAtual)
            }
            formato="circular"
            onSelecionar={(asset) => {
              setImagemSelecionada(asset);
              setFotoRemovida(false);
            }}
            onRemover={() => {
              setImagemSelecionada(null);
              setFotoRemovida(true);
            }}
            disabled={loading}
          />

          <Text style={styles.label}>Nome completo</Text>
          <TextInput
            style={[styles.input, erro && !nome.trim() && styles.inputError]}
            placeholder="Seu nome completo"
            placeholderTextColor={COLORS.textSecondary}
            value={nome}
            onChangeText={(text) => {
              setNome(text);
              if (erro) setErro(false);
            }}
          />

          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={[styles.input, erro && !email.trim() && styles.inputError]}
            placeholder="seu@email.com"
            placeholderTextColor={COLORS.textSecondary}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (erro) setErro(false);
            }}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>
            Nova senha <Text style={styles.optional}>(opcional)</Text>
          </Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={[
                styles.input,
                styles.passwordInput,
                erro &&
                  senha.length > 0 &&
                  !analiseSenha.valido &&
                  styles.inputError,
              ]}
              placeholder="Deixe em branco para manter a senha atual"
              placeholderTextColor={COLORS.textSecondary}
              secureTextEntry={!mostrarSenha}
              value={senha}
              onChangeText={(text) => {
                setSenha(text);
                if (erro) setErro(false);
              }}
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setMostrarSenha(!mostrarSenha)}
            >
              <Ionicons
                name={mostrarSenha ? "eye-off" : "eye"}
                size={20}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
          </View>

          {senha.length > 0 && (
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
              <Text style={[styles.strengthLabel, { color: analiseSenha.cor }]}>
                {analiseSenha.label}
              </Text>
              {analiseSenha.requisitos.map((req, index) => (
                <Text
                  key={index}
                  style={[
                    styles.checklistItem,
                    {
                      color: req.valido ? COLORS.primary : COLORS.textSecondary,
                    },
                  ]}
                >
                  {req.valido ? "✓" : "•"} {req.texto}
                </Text>
              ))}
            </View>
          )}

          <Text style={styles.label}>Telefone</Text>
          <TextInput
            style={[styles.input, erro && !telefone.trim() && styles.inputError]}
            placeholder="(55) 44 444332211"
            placeholderTextColor={COLORS.textSecondary}
            value={telefone}
            onChangeText={(text) => {
              setTelefone(formatarTelefoneDdi(text));
              if (erro) setErro(false);
            }}
            keyboardType="numeric"
            maxLength={18}
          />

          <Text style={styles.label}>CPF</Text>
          <TextInput
            style={[styles.input, erro && !cpf.trim() && styles.inputError]}
            placeholder="000.000.000-00"
            placeholderTextColor={COLORS.textSecondary}
            value={cpf}
            onChangeText={(text) => {
              setCpf(text);
              if (erro) setErro(false);
            }}
            keyboardType="number-pad"
          />

          {mensagemErro ? (
            <View style={styles.erroBox}>
              <Text style={styles.erro}>{mensagemErro}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.botaoSalvar, loading && { opacity: 0.7 }]}
            onPress={handleSalvar}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.textoBotao}>Salvar alterações</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.botaoVoltar}
            onPress={() => navigation.navigate("TelaConfiguracao")}
            disabled={loading}
          >
            <Text style={styles.textoVoltar}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </LayoutPrincipal>

      <ModalSucesso
        visible={modalSucessoVisible}
        titulo="Sucesso!"
        mensagem="Dados do usuário atualizados com sucesso!"
        textoBotao="Continuar"
        onClose={() => {
          setModalSucessoVisible(false);
          navigation.navigate("TelaConfiguracao");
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 20,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  titulo: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  subtitulo: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  optional: {
    fontWeight: "400",
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  input: {
    width: "100%",
    height: 48,
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    paddingHorizontal: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  inputError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight,
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  passwordInput: {
    flex: 1,
    paddingRight: 44,
  },
  eyeButton: {
    position: "absolute",
    right: 12,
    top: 14,
  },
  feedbackContainer: {
    marginTop: -6,
    marginBottom: 14,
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
  erroBox: {
    backgroundColor: COLORS.dangerLight,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  erro: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
  },
  botaoSalvar: {
    width: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
    marginBottom: 10,
  },
  textoBotao: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  botaoVoltar: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  textoVoltar: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "600",
  },
});