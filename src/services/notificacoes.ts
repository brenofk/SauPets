// src/services/notificacoes.ts
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { COLORS } from "../estilos/cores";

const STORAGE_MAP_KEY = "@SauPet:notificacoes_vacinas";
const STORAGE_ENABLED_KEY = "@SauPet:lembretes_ativos";
const CHANNEL_ID = "saupet-lembretes-vacinas";

// Garante que a notificação apareça mesmo se o app estiver aberto
if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

type MapaNotificacoes = Record<string, string[]>;

async function lerMapaNotificacoes(): Promise<MapaNotificacoes> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_MAP_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

async function salvarMapaNotificacoes(mapa: MapaNotificacoes): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_MAP_KEY, JSON.stringify(mapa));
  } catch (error) {
    console.error("Erro ao salvar mapa de notificações:", error);
  }
}

export async function isLembretesAtivos(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(STORAGE_ENABLED_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

export async function setLembretesAtivos(ativo: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_ENABLED_KEY, String(ativo));
  if (!ativo && Platform.OS !== "web") {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await salvarMapaNotificacoes({});
  }
}

export async function solicitarPermissaoNotificacoes(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  if (!Device.isDevice) {
    console.log("Notificações push exigem um dispositivo físico.");
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Lembretes de Vacinas",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: COLORS.primary,
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === "granted";
}

function parseDataReforco(dataStr?: string | null): Date | null {
  if (!dataStr) return null;
  const apenasData = dataStr.includes("T") ? dataStr.split("T")[0] : dataStr;
  const partes = apenasData.split("-");
  if (partes.length !== 3) return null;

  const ano = Number(partes[0]);
  const mes = Number(partes[1]) - 1;
  const dia = Number(partes[2]);
  if (Number.isNaN(ano) || Number.isNaN(mes) || Number.isNaN(dia)) return null;

  // Define o disparo para às 09:00 da manhã no horário local
  return new Date(ano, mes, dia, 9, 0, 0, 0);
}

/**
 * Cancela os lembretes agendados de uma vacina específica.
 */
export async function cancelarLembretesVacina(
  vacinaId: number | string
): Promise<void> {
  if (Platform.OS === "web") return;

  const key = String(vacinaId);
  const mapa = await lerMapaNotificacoes();
  const ids = mapa[key] || [];

  for (const notifId of ids) {
    try {
      await Notifications.cancelScheduledNotificationAsync(notifId);
    } catch {
      // Ignora caso já tenha sido disparada ou cancelada
    }
  }

  delete mapa[key];
  await salvarMapaNotificacoes(mapa);
}

/**
 * Agenda lembretes automáticos (com antecedência escolhida pelo tutor e no dia às 09h00).
 */
export async function agendarLembretesVacina(params: {
  vacinaId: number | string;
  nomeVacina: string;
  nomePet: string;
  dataReforco?: string | null;
  diasAntecedencia?: number;
}): Promise<void> {
  if (Platform.OS === "web") return;

  const {
    vacinaId,
    nomeVacina,
    nomePet,
    dataReforco,
    diasAntecedencia = 3,
  } = params;

  // Sempre limpa agendamentos anteriores dessa vacina antes de reagendar
  await cancelarLembretesVacina(vacinaId);

  const ativo = await isLembretesAtivos();
  if (!ativo || !dataReforco) return;

  const dataAlvo = parseDataReforco(dataReforco);
  if (!dataAlvo) return;

  const permitido = await solicitarPermissaoNotificacoes();
  if (!permitido) return;

  const agora = new Date();
  const idsAgendados: string[] = [];

  // 1. Aviso antecipado conforme escolha do usuário (ex.: 1, 3 ou 7 dias antes às 09:00)
  if (diasAntecedencia > 0) {
    const dataAntecipada = new Date(dataAlvo);
    dataAntecipada.setDate(dataAntecipada.getDate() - diasAntecedencia);

    if (dataAntecipada > agora) {
      const textoPrazo =
        diasAntecedencia === 1
          ? "amanhã"
          : `em ${diasAntecedencia} dias`;

      const idAntecipado = await Notifications.scheduleNotificationAsync({
        content: {
          title: `🐾 Reforço de vacina ${textoPrazo}`,
          body: `A vacina "${nomeVacina}" do ${nomePet} vence ${textoPrazo}. Prepare-se!`,
          data: { vacinaId },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: dataAntecipada,
          channelId: Platform.OS === "android" ? CHANNEL_ID : undefined,
        },
      });
      idsAgendados.push(idAntecipado);
    }
  }

  // 2. Aviso no dia do reforço às 09:00
  if (dataAlvo > agora) {
    const idNoDia = await Notifications.scheduleNotificationAsync({
      content: {
        title: `💉 Hoje é dia de vacina!`,
        body: `O reforço da vacina "${nomeVacina}" do ${nomePet} está previsto para hoje.`,
        data: { vacinaId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: dataAlvo,
        channelId: Platform.OS === "android" ? CHANNEL_ID : undefined,
      },
    });
    idsAgendados.push(idNoDia);
  }

  if (idsAgendados.length > 0) {
    const mapa = await lerMapaNotificacoes();
    mapa[String(vacinaId)] = idsAgendados;
    await salvarMapaNotificacoes(mapa);
  }
}

/**
 * Sincroniza todas as vacinas do usuário no aparelho (útil ao fazer login ou abrir Dashboard).
 */
export async function sincronizarLembretesVacinas(
  vacinas: Array<{
    id: number;
    nome_vacina: string;
    data_reforco?: string | null;
    pet?: { nome: string };
    nome_pet?: string;
  }>
): Promise<void> {
  if (Platform.OS === "web") return;

  const ativo = await isLembretesAtivos();
  if (!ativo) return;

  const mapa = await lerMapaNotificacoes();
  const idsValidos = new Set(vacinas.map((v) => String(v.id)));

  // Remove agendamentos órfãos de vacinas excluídas
  for (const idSalvo of Object.keys(mapa)) {
    if (!idsValidos.has(idSalvo)) {
      await cancelarLembretesVacina(idSalvo);
    }
  }

  // Garante agendamento para vacinas com reforço futuro que ainda não estejam agendadas
  for (const v of vacinas) {
    if (v.data_reforco && !mapa[String(v.id)]) {
      await agendarLembretesVacina({
        vacinaId: v.id,
        nomeVacina: v.nome_vacina,
        nomePet: v.pet?.nome || v.nome_pet || "seu pet",
        dataReforco: v.data_reforco,
      });
    }
  }
}

/**
 * Dispara uma notificação de teste após 5 segundos para validação no celular.
 */
export async function enviarNotificacaoTeste(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  const permitido = await solicitarPermissaoNotificacoes();
  if (!permitido) return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "🐾 Teste de Lembrete — SauPet",
      body: "As notificações de reforço de vacinas estão funcionando perfeitamente!",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: Platform.OS === "android" ? CHANNEL_ID : undefined,
    },
  });

  return true;
}