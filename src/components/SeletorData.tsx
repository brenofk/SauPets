// src/components/SeletorData.tsx
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  StyleProp,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors } from "../estilos/cores";
import { useTheme } from "../contexts/ThemeContext";

type SeletorDataProps = {
  valor: string; // "YYYY-MM-DD" ou ""
  aoMudar: (novaDataIso: string) => void;
  placeholder?: string;
  temErro?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

type CelulaDia = {
  data: Date;
  dia: number;
  mesAtual: boolean;
};

const MESES_EXTENSO = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const MESES_ABREV = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

const DIAS_SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

const isoParaDateLocal = (iso?: string | null): Date | null => {
  if (!iso) return null;
  const limpa = iso.slice(0, 10);
  const [ano, mes, dia] = limpa.split("-").map(Number);
  if (!ano || !mes || !dia) return null;
  const data = new Date(ano, mes - 1, dia);
  if (Number.isNaN(data.getTime())) return null;
  return data;
};

const dateLocalParaIso = (data: Date): string => {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
};

const formatarExibicao = (
  iso?: string | null,
  placeholder = "Selecionar data"
): string => {
  if (!iso) return placeholder;
  const limpa = iso.slice(0, 10);
  const partes = limpa.split("-");
  if (partes.length !== 3) return limpa;
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
};

const mesmaData = (a: Date | null, b: Date | null): boolean => {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
};

const gerarGradeDias = (ano: number, mes: number): CelulaDia[] => {
  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  const ultimoDiaMes = new Date(ano, mes + 1, 0).getDate();
  const ultimoDiaMesAnterior = new Date(ano, mes, 0).getDate();

  const celulas: CelulaDia[] = [];

  for (let i = primeiroDiaSemana - 1; i >= 0; i--) {
    const dia = ultimoDiaMesAnterior - i;
    celulas.push({
      data: new Date(ano, mes - 1, dia),
      dia,
      mesAtual: false,
    });
  }

  for (let dia = 1; dia <= ultimoDiaMes; dia++) {
    celulas.push({
      data: new Date(ano, mes, dia),
      dia,
      mesAtual: true,
    });
  }

  const restantes = 42 - celulas.length;
  for (let dia = 1; dia <= restantes; dia++) {
    celulas.push({
      data: new Date(ano, mes + 1, dia),
      dia,
      mesAtual: false,
    });
  }

  return celulas;
};

export function SeletorData({
  valor,
  aoMudar,
  placeholder = "Selecionar data",
  temErro = false,
  containerStyle,
}: SeletorDataProps): React.ReactElement {
  const { colors, fontScale } = useTheme();
  const styles = useMemo(() => createStyles(colors, fontScale), [colors, fontScale]);
  const hoje = useMemo(() => new Date(), []);
  const [modalVisivel, setModalVisivel] = useState(false);
  const [modoSelecao, setModoSelecao] = useState<"dias" | "mesAno">("dias");
  const [anoExibido, setAnoExibido] = useState(hoje.getFullYear());
  const [mesExibido, setMesExibido] = useState(hoje.getMonth());
  const [anoBaseGrade, setAnoBaseGrade] = useState(hoje.getFullYear() - 5);
  const [dataTemp, setDataTemp] = useState<Date | null>(() =>
    isoParaDateLocal(valor)
  );

  const abrirModal = () => {
    const dataInicial = isoParaDateLocal(valor);
    const referencia = dataInicial ?? new Date();
    setDataTemp(dataInicial);
    setAnoExibido(referencia.getFullYear());
    setMesExibido(referencia.getMonth());
    setAnoBaseGrade(referencia.getFullYear() - 5);
    setModoSelecao("dias");
    setModalVisivel(true);
  };

  const irMesAnterior = () => {
    if (modoSelecao === "mesAno") {
      setAnoBaseGrade((prev) => prev - 12);
      return;
    }
    if (mesExibido === 0) {
      setMesExibido(11);
      setAnoExibido((prev) => prev - 1);
    } else {
      setMesExibido((prev) => prev - 1);
    }
  };

  const irProximoMes = () => {
    if (modoSelecao === "mesAno") {
      setAnoBaseGrade((prev) => prev + 12);
      return;
    }
    if (mesExibido === 11) {
      setMesExibido(0);
      setAnoExibido((prev) => prev + 1);
    } else {
      setMesExibido((prev) => prev + 1);
    }
  };

  const alternarModoSelecao = () => {
    if (modoSelecao === "dias") {
      setAnoBaseGrade(anoExibido - 5);
      setModoSelecao("mesAno");
    } else {
      setModoSelecao("dias");
    }
  };

  const selecionarDia = (celula: CelulaDia) => {
    setDataTemp(celula.data);
    if (!celula.mesAtual) {
      setAnoExibido(celula.data.getFullYear());
      setMesExibido(celula.data.getMonth());
    }
  };

  const selecionarHoje = () => {
    const agora = new Date();
    setDataTemp(agora);
    setAnoExibido(agora.getFullYear());
    setMesExibido(agora.getMonth());
    setModoSelecao("dias");
  };

  const limparSelecao = () => {
    setDataTemp(null);
  };

  const confirmar = () => {
    aoMudar(dataTemp ? dateLocalParaIso(dataTemp) : "");
    setModalVisivel(false);
  };

  const gradeDias = useMemo(
    () => gerarGradeDias(anoExibido, mesExibido),
    [anoExibido, mesExibido]
  );

  const listaAnos = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => anoBaseGrade + idx),
    [anoBaseGrade]
  );

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={abrirModal}
        style={[styles.campo, temErro && styles.campoErro]}
      >
        <Text style={[styles.texto, !valor && styles.placeholder]}>
          {formatarExibicao(valor, placeholder)}
        </Text>
        <Ionicons
          name="calendar-outline"
          size={20}
          color={colors.textSecondary}
        />
      </TouchableOpacity>

      <Modal
        visible={modalVisivel}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisivel(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setModalVisivel(false)}
        >
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Cabeçalho do Calendário */}
            <View style={styles.header}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={irMesAnterior}
                style={styles.navBtn}
              >
                <Ionicons
                  name="chevron-back"
                  size={18}
                  color={colors.textPrimary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={alternarModoSelecao}
                style={styles.headerTitleBtn}
              >
                <Text style={styles.headerTitle}>
                  {modoSelecao === "dias"
                    ? `${MESES_EXTENSO[mesExibido]} ${anoExibido}`
                    : `${anoBaseGrade} – ${anoBaseGrade + 11}`}
                </Text>
                <Ionicons
                  name={modoSelecao === "dias" ? "chevron-down" : "chevron-up"}
                  size={16}
                  color={colors.primary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={irProximoMes}
                style={styles.navBtn}
              >
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textPrimary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            {modoSelecao === "dias" ? (
              <>
                {/* Cabeçalho dos dias da semana */}
                <View style={styles.weekRow}>
                  {DIAS_SEMANA.map((dia, index) => (
                    <View key={`${dia}-${index}`} style={styles.weekCell}>
                      <Text style={styles.weekText}>{dia}</Text>
                    </View>
                  ))}
                </View>

                {/* Grade de dias */}
                <View style={styles.daysGrid}>
                  {gradeDias.map((celula, index) => {
                    const ehHoje = mesmaData(celula.data, hoje);
                    const ehSelecionado = mesmaData(celula.data, dataTemp);

                    return (
                      <TouchableOpacity
                        key={`${celula.data.getTime()}-${index}`}
                        activeOpacity={0.7}
                        onPress={() => selecionarDia(celula)}
                        style={styles.dayCell}
                      >
                        <View
                          style={[
                            styles.dayCircle,
                            ehHoje && !ehSelecionado && styles.dayToday,
                            ehSelecionado && styles.daySelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayText,
                              !celula.mesAtual && styles.dayOutsideText,
                              ehHoje && !ehSelecionado && styles.dayTodayText,
                              ehSelecionado && styles.daySelectedText,
                            ]}
                          >
                            {celula.dia}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            ) : (
              /* Grade de Seleção de Ano e Mês */
              <View style={styles.pickerSection}>
                <Text style={styles.sectionLabel}>Ano</Text>
                <View style={styles.grid4}>
                  {listaAnos.map((ano) => {
                    const selecionado = ano === anoExibido;
                    return (
                      <TouchableOpacity
                        key={ano}
                        activeOpacity={0.75}
                        onPress={() => setAnoExibido(ano)}
                        style={[
                          styles.gridChip,
                          selecionado && styles.gridChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.gridChipText,
                            selecionado && styles.gridChipTextSelected,
                          ]}
                        >
                          {ano}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.sectionLabel, { marginTop: 12 }]}>Mês</Text>
                <View style={styles.grid4}>
                  {MESES_ABREV.map((nomeMes, indiceMes) => {
                    const selecionado = indiceMes === mesExibido;
                    return (
                      <TouchableOpacity
                        key={nomeMes}
                        activeOpacity={0.75}
                        onPress={() => {
                          setMesExibido(indiceMes);
                          setModoSelecao("dias");
                        }}
                        style={[
                          styles.gridChip,
                          selecionado && styles.gridChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.gridChipText,
                            selecionado && styles.gridChipTextSelected,
                          ]}
                        >
                          {nomeMes}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            <View style={styles.divider} />

            {/* Rodapé com ações rápidas */}
            <View style={styles.footer}>
              <View style={styles.quickActions}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={selecionarHoje}
                  style={styles.quickBtn}
                >
                  <Text style={styles.quickBtnHojeText}>Hoje</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={limparSelecao}
                  style={styles.quickBtn}
                >
                  <Text style={styles.quickBtnLimparText}>Limpar</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[styles.modalBtn, styles.modalBtnCancel]}
                  onPress={() => setModalVisivel(false)}
                >
                  <Text style={styles.modalBtnCancelText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  style={[styles.modalBtn, styles.modalBtnConfirm]}
                  onPress={confirmar}
                >
                  <Text style={styles.modalBtnConfirmText}>Confirmar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function createStyles(colors: ThemeColors, fontScale: number) {
  const fs = (size: number) => Math.round(size * fontScale);
  return StyleSheet.create({
    wrapper: {
      width: "100%",
      marginBottom: 10,
    },
    campo: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    campoErro: {
      borderColor: colors.danger,
      backgroundColor: colors.dangerLight,
      borderWidth: 1.5,
    },
    texto: {
      fontSize: fs(15),
      color: colors.textPrimary,
    },
    placeholder: {
      color: colors.textSecondary,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(15, 23, 42, 0.5)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    modalCard: {
      width: "100%",
      maxWidth: 360,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      padding: 18,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.16,
      shadowRadius: 20,
      elevation: 10,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    navBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitleBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
      backgroundColor: colors.primaryLight,
    },
    headerTitle: {
      fontSize: fs(16),
      fontWeight: "700",
      color: colors.textPrimary,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 8,
    },
    weekRow: {
      flexDirection: "row",
      marginTop: 4,
      marginBottom: 6,
    },
    weekCell: {
      width: "14.2857%",
      alignItems: "center",
      paddingVertical: 4,
    },
    weekText: {
      fontSize: fs(12),
      fontWeight: "700",
      color: colors.textSecondary,
    },
    daysGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
    },
    dayCell: {
      width: "14.2857%",
      aspectRatio: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 2,
    },
    dayCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    dayToday: {
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    daySelected: {
      backgroundColor: colors.primary,
    },
    dayText: {
      fontSize: fs(14),
      fontWeight: "500",
      color: colors.textPrimary,
    },
    dayOutsideText: {
      color: colors.textSecondary,
      opacity: 0.45,
    },
    dayTodayText: {
      color: colors.primary,
      fontWeight: "700",
    },
    daySelectedText: {
      color: "#FFFFFF",
      fontWeight: "700",
    },
    pickerSection: {
      paddingVertical: 6,
    },
    sectionLabel: {
      fontSize: fs(12),
      fontWeight: "700",
      color: colors.textSecondary,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      marginBottom: 8,
    },
    grid4: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    gridChip: {
      width: "22.8%",
      paddingVertical: 9,
      borderRadius: 10,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    gridChipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    gridChipText: {
      fontSize: fs(13),
      fontWeight: "600",
      color: colors.textPrimary,
    },
    gridChipTextSelected: {
      color: "#FFFFFF",
      fontWeight: "700",
    },
    footer: {
      marginTop: 6,
      gap: 12,
    },
    quickActions: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    quickBtn: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
    },
    quickBtnHojeText: {
      fontSize: fs(13),
      fontWeight: "700",
      color: colors.primary,
    },
    quickBtnLimparText: {
      fontSize: fs(13),
      fontWeight: "600",
      color: colors.textSecondary,
    },
    modalActions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 10,
    },
    modalBtn: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    modalBtnCancel: {
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modalBtnConfirm: {
      backgroundColor: colors.primary,
    },
    modalBtnCancelText: {
      fontSize: fs(14),
      color: colors.textPrimary,
      fontWeight: "600",
    },
    modalBtnConfirmText: {
      fontSize: fs(14),
      color: "#FFFFFF",
      fontWeight: "700",
    },
  });
}
