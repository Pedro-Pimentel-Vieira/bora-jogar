import React, { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  TouchableOpacity,
  View,
  ScrollView,
  ActivityIndicator,
  Platform,
  Text,
} from "react-native";
import { CalendarDays, SlidersHorizontal } from "lucide-react-native";
import Header from "@/components/header";
import SearchInput from "@/components/searchInput";
import CardTime from "@/components/cardTime";
import { useTeam } from "@/context/teamContext";
import { useAuth } from "@/context/authContext";
import { useTheme } from "@/context/themeContext";
import api from "@/services/axios";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Modal from "react-native-modal";
import CalendarioJogos, { DiaComJogo } from "@/components/calendarioJogos";
import { router } from "expo-router";

interface Anexo {
  id: number;
  public_url?: string | null;
}

interface categoria {
  ID_categoria: number;
  categoria: string;
}

interface Time {
  ID_time: number;
  NM_time: string;
  Anexo?: Anexo | null;
  anexo?: Anexo | null;
  totalPartidas?: number;
  totalJogadores?: number;
  endereco?: string;
  categoria?: categoria[];
  Categoria?: string;
}

interface AgendaResponse {
  diasComJogo?: DiaComJogo[];
}

function obterHojeFormatado() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

type JogoBruto = {
  dataHora?: string | Date;
  [key: string]: unknown;
};

type DiaComJogoNormalizado = {
  dia: string;
  jogos?: JogoBruto[];
};

function normalizarDiasComJogo(entrada: unknown): DiaComJogo[] {
  if (!Array.isArray(entrada)) return [];

  const normalizados: DiaComJogoNormalizado[] = [];

  entrada.forEach((item) => {
      if (!item || typeof item !== "object") return null;

      const dia = "dia" in item && typeof item.dia === "string"
        ? item.dia.slice(0, 10)
        : null;

      const jogos: JogoBruto[] =
        "jogos" in item && Array.isArray(item.jogos)
          ? item.jogos.map((jogo: unknown) => {
              if (!jogo || typeof jogo !== "object") return {};

              return {
                ...jogo,
                dataHora:
                  "dataHora" in jogo &&
                  (typeof jogo.dataHora === "string" || jogo.dataHora instanceof Date)
                    ? jogo.dataHora
                    : undefined,
              };
            })
          : [];

      if (!dia) return;

      normalizados.push({ dia, jogos });
    });

  return normalizados;
}

const getRecentesKey = (idUsuario: number) => `@times_recentes_${idUsuario}`;

async function salvarTimeRecente(time: Time, idUsuario: number) {
  try {
    const key = getRecentesKey(idUsuario);

    const recentesSalvos = await AsyncStorage.getItem(key);
    const recentes: Time[] = recentesSalvos ? JSON.parse(recentesSalvos) : [];

    const semDuplicado = recentes.filter((item) => item.ID_time !== time.ID_time);
    const novaLista = [time, ...semDuplicado].slice(0, 5);

    await AsyncStorage.setItem(key, JSON.stringify(novaLista));
  } catch (error) {
    console.log("Erro ao salvar recente:", error);
  }
}

async function carregarTimesRecentes(idUsuario: number) {
  try {
    const key = getRecentesKey(idUsuario);

    const recentesSalvos = await AsyncStorage.getItem(key);
    const recentes: Time[] = recentesSalvos ? JSON.parse(recentesSalvos) : [];

    return recentes;
  } catch (error) {
    console.log("Erro ao carregar recentes:", error);
    return [];
  }
}

export default function Buscar() {
  const { team, fetchTeamResumo } = useTeam();
  const { user } = useAuth();
  const { brandColor } = useTheme();

  const [favoritos, setFavoritos] = useState<number[]>([]);
  const [busca, setBusca] = useState("");
  const [times, setTimes] = useState<Time[]>([]);
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [salvandoFavorito, setSalvandoFavorito] = useState<number | null>(null);
  const [recentes, setRecentes] = useState<Time[]>([]);
  const [modalAgendaVisivel, setModalAgendaVisivel] = useState(false);
  const [dataSelecionada, setDataSelecionada] = useState<string | null>(null);
  const [diasComJogo, setDiasComJogo] = useState<DiaComJogo[]>([]);
  const [loadingAgenda, setLoadingAgenda] = useState(false);

  useEffect(() => {
    if (!team?.ID_time) return;

    const idsFavoritos = (team.favoritos ?? []).map((item) => item.ID_time);
    setFavoritos(idsFavoritos);
  }, [team?.ID_time]);

  useEffect(() => {
    async function buscarRecentes() {
      if (!user?.ID_usuario) return;

      const lista = await carregarTimesRecentes(user.ID_usuario);
      setRecentes(lista);
    }

    buscarRecentes();
  }, [user?.ID_usuario]);

  useEffect(() => {
    async function buscarTimes() {
      try {
        setLoadingTimes(true);

        const response = await api.get("/time");
        const lista = (response.data ?? []) as Time[];

        const listaFiltrada = lista.filter(
          (item) => item.ID_time !== team?.ID_time
        );

        setTimes(listaFiltrada);
      } catch (error) {
        console.log("Erro ao buscar times:", error);
      } finally {
        setLoadingTimes(false);
      }
    }

    if (team?.ID_time) {
      buscarTimes();
    }
  }, [team?.ID_time]);

  useEffect(() => {
    async function buscarAgenda() {
      if (!team?.ID_time || !modalAgendaVisivel) return;

      try {
        setLoadingAgenda(true);
        const response = await api.get(`/time/agenda/${team.ID_time}`);
        const agenda = response.data as AgendaResponse;
        setDiasComJogo(normalizarDiasComJogo(agenda.diasComJogo));
      } catch (error) {
        console.log("Erro ao buscar agenda:", error);
        setDiasComJogo([]);
      } finally {
        setLoadingAgenda(false);
      }
    }

    buscarAgenda();
  }, [modalAgendaVisivel, team?.ID_time]);

  async function handleAbrirTime(time: Time) {
    if (!user?.ID_usuario) return;

    await salvarTimeRecente(time, user.ID_usuario);

    setRecentes((prev) => {
      const semDuplicado = prev.filter((item) => item.ID_time !== time.ID_time);
      return [time, ...semDuplicado].slice(0, 5);
    });

    router.push({
      pathname: "/(tabs)/convites/criarConvite",
      params: {
        idTime: String(time.ID_time),
        nomeTime: time.NM_time,
        fotoTime: time.anexo?.public_url ?? time.Anexo?.public_url ?? "",
        localizacao: formatarEndereco(time.endereco),
        categoria:
          time.categoria?.map((cat) => cat.categoria).filter(Boolean).join(", ") ||
          time.Categoria ||
          "Categoria nao informada",
        jogadores: String(time.totalJogadores ?? 0),
      },
    });
  }

  async function handleToggleFavorito(idTime: number) {
    if (!user?.ID_usuario) return;
    if (salvandoFavorito === idTime) return;

    const jaEhFavorito = favoritos.includes(idTime);

    try {
      setSalvandoFavorito(idTime);

      setFavoritos((prev) =>
        jaEhFavorito
          ? prev.filter((id) => id !== idTime)
          : [...prev, idTime]
      );

      if (jaEhFavorito) {
        await api.delete(`/time/usuario/${user.ID_usuario}/favorito/${idTime}`);
      } else {
        await api.post(`/time/usuario/${user.ID_usuario}/favorito/${idTime}`);
      }

      await fetchTeamResumo(user.ID_usuario);
    } catch (error) {
      setFavoritos((prev) =>
        jaEhFavorito
          ? [...prev, idTime]
          : prev.filter((id) => id !== idTime)
      );

      console.log("Erro ao alterar favorito:", error);
    } finally {
      setSalvandoFavorito(null);
    }
  }

  function formatarEndereco(endereco?: string) {
    if (!endereco) return "Local não informado";
    return endereco;
  }

  const timesFiltrados = useMemo(() => {
    return times.filter((time) =>
      time.NM_time.toLowerCase().includes(busca.toLowerCase())
    );
  }, [times, busca]);

  const favoritosDetalhados = useMemo(() => {
    return (team?.favoritos ?? []).filter((item) => item.ID_time !== team?.ID_time) as Time[];
  }, [team?.favoritos, team?.ID_time]);

  const exibindoBusca = busca.trim().length > 0;

  function renderLista(lista: Time[]) {
    return (
      <View className="gap-3">
        {lista.map((time) => (
          <CardTime
            key={time.ID_time}
            fotoTime={time.anexo?.public_url ?? time.Anexo?.public_url ?? ""}
            nomeTime={time.NM_time}
            localizacao={formatarEndereco(time.endereco)}
            categoria={
                time.categoria?.map((cat) => cat.categoria).filter(Boolean).join(", ") ||
                time.Categoria ||
                "Categoria não informada"
            }
            jogadores={`${time.totalJogadores ?? 0} ${(time.totalJogadores ?? 0) === 1 ? "jogador" : "jogadores"}`}
            favorito={favoritos.includes(time.ID_time)}
            onPressFavorito={() => handleToggleFavorito(time.ID_time)}
            onPress={() => handleAbrirTime(time)}
          />
        ))}
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1, backgroundColor: "#333333" }}
      >
        <Header
          titulo="Buscar Times"
          botaoDireita={
            <TouchableOpacity>
              <SlidersHorizontal size={24} color={brandColor} />
            </TouchableOpacity>
          }
        />

        <SearchInput value={busca} onChangeText={setBusca} />

        <TouchableOpacity
          onPress={() => {
            setDataSelecionada(obterHojeFormatado());
            setModalAgendaVisivel(true);
          }}
          className=" flex-row items-center justify-center gap-2 rounded-full px-3 py-2"
        >
          <CalendarDays size={22} color={brandColor} />
          <Text className="font-urbanist text-[22px] text-color-body">
            Agenda de jogos
          </Text>
        </TouchableOpacity>

        {loadingTimes ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={brandColor} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}>
            {exibindoBusca ? (
              timesFiltrados.length > 0 ? (
                renderLista(timesFiltrados)
              ) : (
                <Text className="text-color-body font-urbanist text-base mt-4">
                  Nenhum time encontrado.
                </Text>
              )
            ) : (
              <View className="gap-8">
                <View>
                  <Text className="text-color-body text-[24px] font-medium leading-normal font-urbanist py-6 px-2">
                    Recentes
                  </Text>

                  {recentes.length > 0 ? (
                    renderLista(recentes)
                  ) : (
                    <Text className="text-color-body font-urbanist text-base">
                      Nenhum time recente.
                    </Text>
                  )}
                </View>

                <View>
                  <Text className="text-color-body font-urbanist text-[28px] py-6 px-2">
                    Times favoritados
                  </Text>

                  {favoritosDetalhados.length > 0 ? (
                    renderLista(favoritosDetalhados)
                  ) : (
                    <Text className="text-color-body font-urbanist text-base">
                      Nenhum time favoritado.
                    </Text>
                  )}
                </View>
              </View>
            )}
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      <Modal
        isVisible={modalAgendaVisivel}
        onBackdropPress={() => setModalAgendaVisivel(false)}
        onBackButtonPress={() => setModalAgendaVisivel(false)}
        animationIn="zoomIn"
        animationOut="zoomOut"
        animationInTiming={220}
        animationOutTiming={180}
        backdropTransitionInTiming={220}
        backdropTransitionOutTiming={180}
        backdropOpacity={0.75}
        backdropColor="#000000"
        coverScreen={true}
        statusBarTranslucent={true}
        style={{ margin: 0, alignItems: "center", justifyContent: "center" }}
      >

        <View className="w-[92%] max-w-[430px] rounded-[32px] bg-color-background px-4 py-4">
          {loadingAgenda ? (
            <View className="items-center justify-center py-24">
              <ActivityIndicator size="large" color={brandColor} />
            </View>
          ) : (
            <CalendarioJogos
              diasComJogo={diasComJogo}
              dataSelecionada={dataSelecionada}
              onSelecionarData={setDataSelecionada}
              onPressConfirmar={() => setModalAgendaVisivel(false)}
            />
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}
