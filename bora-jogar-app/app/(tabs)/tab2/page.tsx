import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  TouchableOpacity,
  View,
  ScrollView,
  ActivityIndicator,
  Platform,
  Text,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { CalendarDays, Clock3, Mic, Search, SlidersHorizontal, Trophy, Users } from "lucide-react-native";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";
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
import Svg, { Path, G } from "react-native-svg";

interface Anexo {
  id: number;
  public_url?: string | null;
}

interface categoria {
  ID_categoria: number;
  categoria: string;
}

interface Modalidade {
  ID_modalidade: number;
  modalidade: string;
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
  Categoria?: string | null;
  modalidades?: Modalidade[];
  distanciaKm?: number | null;
}

interface AgendaResponse {
  diasComJogo?: DiaComJogo[];
}

type AgendaTimeMap = Record<number, DiaComJogo[]>;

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

const MENSAGENS_BUSCA = [
  "Procurando times...",
  "Identificando modalidade...",
  "Verificando categoria...",
  "Checando os dias...",
  "Ajustando o horário...",
  "Filtrando por localização...",
];

const getRecentesKey = (idUsuario: number) => `@times_recentes_${idUsuario}`;

function getParamValue(value?: string | string[]) {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function normalizarTexto(value?: string | null) {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getDiaDaSemana(dateValue: string | Date) {
  const date = new Date(dateValue);
  const dia = date.getDay();
  const mapa = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"];
  return mapa[dia] ?? "";
}

function getHoraMinuto(dateValue: string | Date) {
  const date = new Date(dateValue);
  const hora = String(date.getHours()).padStart(2, "0");
  const minuto = String(date.getMinutes()).padStart(2, "0");
  return `${hora}:${minuto}`;
}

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
  const searchParams = useLocalSearchParams<{
    busca?: string;
    dias?: string;
    horario?: string;
    modalidade?: string;
    categoria?: string;
  }>();
  const { team, fetchTeamResumo } = useTeam();
  const { user } = useAuth();
  const { brandColor } = useTheme();

  const [favoritos, setFavoritos] = useState<number[]>([]);
  const [busca, setBusca] = useState(getParamValue(searchParams.busca));
  const [times, setTimes] = useState<Time[]>([]);
  const [agendasPorTime, setAgendasPorTime] = useState<AgendaTimeMap>({});
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [salvandoFavorito, setSalvandoFavorito] = useState<number | null>(null);
  const [recentes, setRecentes] = useState<Time[]>([]);
  const [modalAgendaVisivel, setModalAgendaVisivel] = useState(false);
  const [dataSelecionada, setDataSelecionada] = useState<string | null>(null);
  const [diasComJogo, setDiasComJogo] = useState<DiaComJogo[]>([]);
  const [loadingAgenda, setLoadingAgenda] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [carregandoIABusca, setCarregandoIABusca] = useState(false);
  const [mensagemIABusca, setMensagemIABusca] = useState("");
  const [filtrosIAVisiveis, setFiltrosIAVisiveis] = useState(false);
  const [filtrosIA, setFiltrosIA] = useState<{
    busca: string | null;
    modalidade: string | null;
    categoria: string | null;
    dias: string[] | null;
    horario: string | null;
  }>({ busca: null, modalidade: null, categoria: null, dias: null, horario: null });
  const buscaAnimRef = useRef(new Animated.Value(0)).current;
  const rodarBuscaRef = useRef(new Animated.Value(0)).current;
  const recordingRef = useRef<Audio.Recording | null>(null);
  const abrirFiltrosAposLoadingRef = useRef(false);

  const diasSelecionados = useMemo(() => {
    return getParamValue(searchParams.dias)
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
  }, [searchParams.dias]);

  const horarioFiltro = getParamValue(searchParams.horario);
  const modalidadeFiltro = getParamValue(searchParams.modalidade);
  const categoriaFiltro = getParamValue(searchParams.categoria);

  const horariosSelecionados = useMemo(() => {
    return horarioFiltro
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }, [horarioFiltro]);

  const filtrosAtivos =
    diasSelecionados.length > 0 ||
    horariosSelecionados.length > 0 ||
    !!modalidadeFiltro ||
    !!categoriaFiltro;
  const precisaBuscarAgendas =
    diasSelecionados.length > 0 || horariosSelecionados.length > 0;

  useEffect(() => {
    if (!team?.ID_time) return;

    const idsFavoritos = (team.favoritos ?? []).map((item) => item.ID_time);
    setFavoritos(idsFavoritos);
  }, [team?.ID_time, team?.favoritos]);

  useEffect(() => {
    setBusca(getParamValue(searchParams.busca));
  }, [searchParams.busca]);

  useEffect(() => {
    async function buscarRecentes() {
      if (!user?.ID_usuario) return;

      const lista = await carregarTimesRecentes(user.ID_usuario);
      setRecentes(lista);
    }

    buscarRecentes();
  }, [user?.ID_usuario]);

  useEffect(() => {
    let ativo = true;

    async function buscarTimes() {
      try {
        setLoadingTimes(true);

        const response = await api.get("/time");
        const lista = (response.data ?? []) as Time[];

        const listaFiltrada = lista.filter(
          (item) => item.ID_time !== team?.ID_time
        );

        if (!ativo) return;

        setTimes(listaFiltrada);

        if (!precisaBuscarAgendas) {
          setAgendasPorTime({});
          return;
        }

        const agendas = await Promise.all(
          listaFiltrada.map(async (item) => {
            try {
              const agendaResponse = await api.get(`/time/agenda/${item.ID_time}`);
              const agenda = agendaResponse.data as AgendaResponse;
              return [item.ID_time, normalizarDiasComJogo(agenda.diasComJogo)] as const;
            } catch {
              return [item.ID_time, []] as const;
            }
          })
        );

        if (!ativo) return;

        setAgendasPorTime(Object.fromEntries(agendas) as AgendaTimeMap);
      } catch (error) {
        console.log("Erro ao buscar times:", error);
      } finally {
        if (ativo) {
          setLoadingTimes(false);
        }
      }
    }

    if (team?.ID_time) {
      buscarTimes();
    }

    return () => {
      ativo = false;
    };
  }, [precisaBuscarAgendas, team?.ID_time]);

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

  function iniciarAnimacaoBola() {
    Animated.loop(
      Animated.sequence([
        Animated.timing(buscaAnimRef, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(buscaAnimRef, {
          toValue: 0,
          duration: 0,
          useNativeDriver: false,
        }),
      ])
    ).start();
    Animated.loop(
      Animated.timing(rodarBuscaRef, {
        toValue: 1,
        duration: 800,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }

  function pararAnimacaoBola() {
    buscaAnimRef.stopAnimation();
    buscaAnimRef.setValue(0);
    rodarBuscaRef.stopAnimation();
    rodarBuscaRef.setValue(0);
  }

  function aplicarFiltrosIA() {
    setFiltrosIAVisiveis(false);
    if (filtrosIA.busca) setBusca(filtrosIA.busca);
    router.setParams({
      ...(filtrosIA.modalidade ? { modalidade: filtrosIA.modalidade } : { modalidade: undefined }),
      ...(filtrosIA.categoria ? { categoria: filtrosIA.categoria } : { categoria: undefined }),
      ...(filtrosIA.dias?.length ? { dias: filtrosIA.dias.join(",") } : { dias: undefined }),
      ...(filtrosIA.horario ? { horario: filtrosIA.horario } : { horario: undefined }),
    });
  }

  async function toggleGravacao() {
    if (!gravando) {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permissão negada", "Permita o acesso ao microfone para usar essa funcionalidade.");
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();
      recordingRef.current = recording;
      setGravando(true);
    } else {
      const recording = recordingRef.current;
      if (!recording) return;
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      recordingRef.current = null;
      setGravando(false);
      if (uri) await enviarAudioBusca(uri);
    }
  }

  async function enviarAudioBusca(uri: string) {
    setCarregandoIABusca(true);
    setMensagemIABusca(MENSAGENS_BUSCA[0]);
    iniciarAnimacaoBola();
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % MENSAGENS_BUSCA.length;
      setMensagemIABusca(MENSAGENS_BUSCA[i]);
    }, 1500);
    try {
      const [modalidadesResponse, categoriasResponse] = await Promise.all([
        api.get("/time/modalidades"),
        api.get("/time/categorias"),
      ]);
      const modalidades = modalidadesResponse.data;
      const categorias = categoriasResponse.data;
      console.log('modalidades:', modalidades);
      console.log('categorias:', categorias);
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: "base64" as any });
      console.log('base64 gerado, tamanho:', base64.length);
      const res = await api.post("/ia/busca/audio", {
        audioBase64: base64,
        mimeType: "audio/m4a",
        modalidades,
        categorias,
      });
      console.log('resposta da IA:', JSON.stringify(res.data));
      const filtros = (res.data as any).filtros ?? {};

      clearInterval(interval);
      pararAnimacaoBola();
      setCarregandoIABusca(false);

      console.log('setando filtrosIA:', filtros);
      setFiltrosIA({
        busca: filtros.busca ?? null,
        modalidade: filtros.modalidade ?? null,
        categoria: filtros.categoria ?? null,
        dias: filtros.dias ? (Array.isArray(filtros.dias) ? filtros.dias : [filtros.dias]) : null,
        horario: filtros.horario ?? null,
      });
      console.log('abrindo modal filtros');
      abrirFiltrosAposLoadingRef.current = true;
    } catch (error: any) {
      console.log('ERRO:', error?.response?.data || error?.message || error);
      clearInterval(interval);
      pararAnimacaoBola();
      setCarregandoIABusca(false);
      Alert.alert("Erro", "Não foi possível processar o áudio. Tente novamente.");
    }
  }

  const timesFiltrados = useMemo(() => {
    return times.filter((time) => {
      const matchBusca = time.NM_time.toLowerCase().includes(busca.toLowerCase());

      const matchCategoria = categoriaFiltro
        ? normalizarTexto(time.Categoria) === normalizarTexto(categoriaFiltro)
        : true;

      const matchModalidade = modalidadeFiltro
        ? (time.modalidades ?? []).some(
            (item) =>
              normalizarTexto(item.modalidade) === normalizarTexto(modalidadeFiltro)
          )
        : true;

      const agenda = agendasPorTime[time.ID_time] ?? [];
      const jogosAgenda = agenda.flatMap((dia) => dia.jogos ?? []);

      const matchDias = diasSelecionados.length
        ? jogosAgenda.some((jogo) =>
            diasSelecionados.includes(getDiaDaSemana(jogo.dataHora ?? ""))
          )
        : true;

      const matchHorario = horariosSelecionados.length
        ? jogosAgenda.some((jogo) =>
            horariosSelecionados.includes(getHoraMinuto(jogo.dataHora ?? ""))
          )
        : true;

      return (
        matchBusca &&
        matchCategoria &&
        matchModalidade &&
        matchDias &&
        matchHorario
      );
    });
  }, [
    agendasPorTime,
    busca,
    categoriaFiltro,
    diasSelecionados,
    horariosSelecionados,
    modalidadeFiltro,
    times,
  ]);

  const favoritosDetalhados = useMemo(() => {
    return (team?.favoritos ?? []).filter((item) => item.ID_time !== team?.ID_time) as Time[];
  }, [team?.favoritos, team?.ID_time]);

  const exibindoBusca = busca.trim().length > 0 || filtrosAtivos;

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
            <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
              <TouchableOpacity onPress={toggleGravacao} disabled={carregandoIABusca}>
                <Mic size={24} color={gravando ? "#ef4444" : brandColor} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/filtros-pesquisa",
                    params: {
                      ...(busca.trim() ? { busca: busca.trim() } : {}),
                      ...(diasSelecionados.length ? { dias: diasSelecionados.join(",") } : {}),
                      ...(horarioFiltro ? { horario: horarioFiltro } : {}),
                      ...(modalidadeFiltro ? { modalidade: modalidadeFiltro } : {}),
                      ...(categoriaFiltro ? { categoria: categoriaFiltro } : {}),
                    },
                  })
                }
              >
                <SlidersHorizontal size={24} color={brandColor} />
              </TouchableOpacity>
            </View>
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
                <View className="items-center justify-center py-8">
                <Svg width="270" height="270" viewBox="0 0 270 270" fill="none">
<Path d="M134.476 263.088C202.605 263.088 257.834 234.33 257.834 198.855C257.834 163.38 202.605 134.622 134.476 134.622C66.3477 134.622 11.1186 163.38 11.1186 198.855C11.1186 234.33 66.3477 263.088 134.476 263.088Z" fill="#EDEDED"/>
<Path d="M213.505 207.246C231.677 207.246 246.407 198.741 246.407 188.249C246.407 177.757 231.677 169.252 213.505 169.252C195.334 169.252 180.603 177.757 180.603 188.249C180.603 198.741 195.334 207.246 213.505 207.246Z" fill="#D1D1D1"/>
<Path d="M81 176.974C93.5874 184.242 94.1004 196.241 81.5076 203.509C68.9148 210.778 48.0006 210.562 35.4078 203.293C22.815 196.025 22.8204 184.242 35.4078 176.974C47.9952 169.705 68.4018 169.705 81 176.974Z" fill="#D1D1D1"/>
<Path d="M183.676 216.14L142.355 192.283C141.63 191.915 140.829 191.724 140.017 191.724C139.204 191.724 138.403 191.915 137.678 192.283L96.3576 216.14C95.067 216.885 95.067 218.095 96.3576 218.84L115.177 229.705L97.5996 239.851C94.0302 241.909 88.2198 241.909 84.6396 239.851L56.9916 223.889C55.4688 223.009 54.6264 221.902 54.6264 220.779C54.6264 219.655 55.4688 218.543 56.9916 217.663L81.4914 203.515C81.6204 203.447 81.7345 203.354 81.8267 203.242C81.919 203.129 81.9874 202.999 82.028 202.859C82.0686 202.719 82.0804 202.572 82.0629 202.428C82.0453 202.283 81.9987 202.144 81.9258 202.017C81.8529 201.891 81.7552 201.781 81.6387 201.694C81.5222 201.606 81.3892 201.544 81.2477 201.509C81.1062 201.474 80.9592 201.469 80.8155 201.492C80.6718 201.516 80.5343 201.568 80.4114 201.646L55.9224 215.784C53.703 217.069 52.4772 218.84 52.4772 220.773C52.4772 222.706 53.703 224.472 55.9224 225.757L83.5704 241.72C85.9082 242.925 88.5003 243.553 91.1304 243.553C93.7605 243.553 96.3525 242.925 98.6904 241.72L117.347 230.952L137.7 242.697C138.425 243.065 139.226 243.256 140.038 243.256C140.851 243.256 141.652 243.065 142.376 242.697L183.697 218.84C184.966 218.095 184.966 216.885 183.676 216.14Z" fill="#D1D1D1"/>
<Path d="M230.893 179.328C230.893 179.328 232.394 157.091 231.973 148.894C231.622 142.414 230.742 139.714 230.558 138.251C230.558 138.251 228.965 123.131 228.836 110.23C228.771 104.031 228.199 99.6244 224.802 92.2588L202.97 97.4806C202.527 100.753 201.026 122.515 200.669 141.863C200.362 158.803 200.842 173.631 200.842 173.631V174.522C200.842 175.516 200.626 176.207 199.989 177.795C199.192 179.84 198.049 181.733 196.609 183.389C196.16 183.875 193.045 186.597 192.634 187.169C191.295 188.73 194.071 189.61 196.128 189.329C198.288 189.038 201.668 188.211 202.608 186.894C203.245 186.008 203.726 182.925 204.379 182.034C206.588 179.021 207.495 177.714 207.511 176.763C207.544 175.025 206.944 174.339 206.728 173.356C206.906 171.304 211.34 154.429 211.415 148.451C211.453 145.605 211.259 141.685 211.259 141.685L214.693 121.964C216.022 126.889 218.354 139.115 219.143 143.807C220.099 149.542 222.599 164.262 224.078 173.043C224.645 176.429 224.91 178.14 225.158 179.712L225.218 180.381C225.266 181.235 225.887 190.361 226.222 192.261C226.924 196.252 230.472 195.75 231.039 192.521C231.525 189.777 230.92 181.267 230.904 180.225L230.893 179.328Z" fill="#FFA8A7"/>
<Path d="M230.893 179.329C231.898 179.329 231.239 183.223 231.498 185.712C231.773 188.385 232.648 190.34 232.902 192.527C233.242 194.438 232.949 196.408 232.065 198.137C231.368 199.757 227.858 201.917 226.525 199.644C225.191 197.371 224.905 194.741 225.061 192.246C225.218 189.751 225.061 188.077 225.11 186.117C225.158 184.389 223.889 179.977 225.191 179.729L225.25 180.398C225.72 181.333 230.461 181.516 230.936 180.252L230.893 179.329Z" fill="#4F4F4F"/>
<Path d="M207.738 178.886C208.046 180.133 207.738 183.557 207.738 183.557C207.738 183.557 207.198 184.739 205.27 185.522L204.406 180.76L207.738 178.886Z" fill="#4F4F4F"/>
<Path d="M205.259 185.523L201.015 184.13L199.989 180.36L204.763 182.774L205.259 185.523Z" fill="black"/>
<Path d="M200.842 174.523V173.632C200.264 173.912 198.995 178.562 197.278 181.732C195.712 184.642 192.607 186.262 191.597 187.531C190.247 189.221 192.872 191.408 197.078 190.507C199.168 190.058 202.333 188.725 203.191 187.315C204.05 185.906 204.336 183.314 205.038 182.277C205.74 181.24 207.409 180.047 207.738 178.87C208.012 177.807 208.012 176.692 207.738 175.63C207.409 174.55 207.117 173.259 206.75 173.378V174.193C206.469 174.766 205.448 175.435 203.326 175.554C202.289 175.603 201.307 175.446 200.842 174.523Z" fill="#4F4F4F"/>
<Path d="M202.527 97.2001C202.527 97.2001 201.085 113.222 200.621 127.408C200.156 141.593 200.572 159.899 200.572 159.899C200.572 159.899 202.036 160.947 205.259 161.093C208.483 161.239 209.579 160.164 209.579 160.164C209.579 160.164 211.55 153.733 211.858 149.207C212.054 146.758 212.054 144.297 211.858 141.847L214.736 122.915C214.736 122.915 218.387 141.556 218.803 143.807C219.218 146.059 222.712 165.98 222.712 165.98C222.712 165.98 224.084 167.243 227.605 167.179C230.72 167.119 231.622 166.001 231.622 166.001C231.622 166.001 232.373 153.787 232.2 148.57C232.054 143.969 231.001 140.308 230.791 137.322C230.58 134.336 230.461 117.342 230.251 110.862C230.04 104.382 229.5 98.8201 223.954 91.0225L202.527 97.2001Z" fill="#4F4F4F"/>
<Path d="M214.758 122.931L212.36 111.051C212.36 111.051 208.186 109.971 206.237 107.411C206.237 107.411 206.777 110.241 211.097 112.05L213.646 123.865L212.76 136.08L214.758 122.931Z" fill="#4F4F4F"/>
<Path d="M172.022 94.2461C173.56 94.4807 175.131 94.3644 176.618 93.9059C175.965 93.5795 175.354 93.1751 174.798 92.7017C174.543 92.4968 174.378 92.2007 174.338 91.8761C174.297 91.5515 174.385 91.224 174.582 90.9629C174.782 90.7469 175.279 91.2491 176.402 91.5677C177.838 91.9727 178.88 92.0591 180.263 92.8583C180.784 93.1618 181.397 93.269 181.991 93.1607C185.36 92.5289 193.217 88.8407 196.819 86.9183C197.554 83.9213 198.828 79.5149 200.399 74.0177C201.852 68.9525 204.179 66.7385 207.895 66.8195L207.36 77.8193C207.36 77.8193 205.589 85.4171 203.396 91.6217C203.013 92.7017 201.474 93.9599 198.655 95.0075C195.005 96.3629 190.598 97.6427 185.215 99.1169C183.033 99.7383 180.804 100.181 178.551 100.44C172.859 100.926 170.678 99.3599 169.911 98.2367C167.729 95.1371 169.02 93.6467 172.022 94.2461Z" fill="#FFA8A7"/>
<Path d="M217.469 66.7378L222.664 67.1374C222.216 69.2487 222.343 71.4412 223.031 73.4869C223.718 75.5326 224.941 77.3565 226.573 78.769L224.257 88.1002C224.332 89.2558 226.244 93.1438 228.096 97.3234C224.613 101.989 207.527 103.582 201.955 99.4834C202.813 95.0878 203.456 91.7506 203.629 90.082L203.348 84.0502C196.36 78.3208 204.79 69.589 207.895 66.8134L211.793 66.6406L217.469 66.7378Z" fill={brandColor}/>
<Path d="M239.344 113.227C238.967 112.932 238.669 112.55 238.475 112.113C238.28 111.676 238.197 111.198 238.232 110.721C238.324 109.852 238.523 108.761 238.885 108.34C239.247 107.918 241.515 104.835 242.519 106.628C243.599 108.583 243.378 109.376 243.378 109.376L239.344 113.227Z" fill="#F28F8F"/>
<Path d="M232.346 154.439C229.908 154.358 227.534 153.639 225.461 152.355L198.499 136.781C194.335 134.378 190.939 128.508 190.939 123.697V101.076C190.936 100.319 190.734 99.5763 190.354 98.9217C189.974 98.2671 189.428 97.7239 188.772 97.3465C188.116 96.9692 187.372 96.7709 186.615 96.7716C185.858 96.7722 185.114 96.9718 184.459 97.3504L175.019 102.815C174.896 102.893 174.759 102.946 174.615 102.969C174.472 102.993 174.325 102.987 174.183 102.953C174.042 102.918 173.909 102.855 173.792 102.768C173.676 102.68 173.578 102.57 173.505 102.444C173.432 102.318 173.385 102.179 173.368 102.034C173.35 101.889 173.362 101.743 173.403 101.603C173.443 101.463 173.512 101.333 173.604 101.22C173.696 101.107 173.81 101.014 173.939 100.947L183.406 95.4766C184.39 94.9083 185.506 94.6089 186.643 94.6084C187.779 94.6079 188.896 94.9062 189.88 95.4735C190.865 96.0409 191.683 96.8572 192.253 97.8406C192.823 98.824 193.123 99.9399 193.126 101.076V123.697C193.126 127.747 196.096 132.877 199.606 134.913L226.568 150.476C230.018 152.468 233.221 152.814 235.575 151.458C237.929 150.103 239.231 147.138 239.231 143.169V114.29C239.231 109.398 242.357 103.76 246.348 101.454L252.931 97.6744C253.054 97.5962 253.191 97.5437 253.335 97.5201C253.478 97.4965 253.625 97.5021 253.767 97.5368C253.908 97.5715 254.041 97.6344 254.158 97.7218C254.274 97.8091 254.372 97.9192 254.445 98.0453C254.518 98.1714 254.565 98.311 254.582 98.4556C254.6 98.6001 254.588 98.7468 254.547 98.8867C254.507 99.0266 254.438 99.1568 254.346 99.2696C254.254 99.3823 254.14 99.4752 254.011 99.5428L247.428 103.323C244.156 105.213 241.391 110.229 241.391 114.285V143.164C241.391 147.948 239.706 151.556 236.655 153.321C235.344 154.072 233.856 154.458 232.346 154.439Z" fill="#4F4F4F"/>
<Path d="M185.76 104.377V106.142C185.76 108.967 183.778 112.406 181.327 113.816L164.975 123.26L148.349 113.659V99.2628L164.473 91.8C167.038 90.6174 171.099 90.801 173.551 92.2104L181.316 96.6978C183.762 98.1126 185.76 101.552 185.76 104.377Z" fill="#4F4F4F"/>
<Path d="M164.473 91.8C167.038 90.6174 171.099 90.801 173.551 92.2104L181.316 96.6978C183.762 98.1072 183.665 100.213 181.1 101.401L164.959 108.853L148.327 99.2574L164.473 91.8Z" fill="#4F4F4F"/>
<Path opacity="0.15" d="M166.531 105.397C167.175 105.817 167.711 106.383 168.096 107.049C168.48 107.715 168.703 108.463 168.745 109.231V121.073L164.965 123.233L148.338 113.632V99.2624L152.55 97.3184L166.531 105.397Z" fill="black"/>
<Path d="M146.918 96.7843C147.167 96.6684 147.443 96.6213 147.716 96.6478C147.99 96.6744 148.251 96.7738 148.473 96.9355L164.824 106.38C165.469 106.801 166.006 107.368 166.391 108.035C166.776 108.702 166.997 109.45 167.038 110.22V124.303C167.068 124.577 167.023 124.853 166.909 125.104C166.795 125.355 166.616 125.57 166.39 125.728C166.012 125.939 164.678 126.711 164.306 126.932C164.056 127.048 163.779 127.095 163.505 127.069C163.231 127.042 162.968 126.943 162.745 126.781L146.389 117.337C145.744 116.916 145.208 116.35 144.824 115.684C144.439 115.018 144.217 114.271 144.175 113.503V99.4195C144.146 99.1455 144.19 98.8687 144.303 98.6174C144.416 98.3661 144.593 98.1491 144.817 97.9885L146.918 96.7843Z" fill="#4F4F4F"/>
<Path d="M162.745 107.579L146.389 98.1401C145.168 97.4327 144.175 98.0051 144.175 99.4199V113.503C144.217 114.271 144.439 115.018 144.824 115.685C145.208 116.351 145.744 116.917 146.389 117.337L162.745 126.782C163.966 127.489 164.959 126.917 164.959 125.502V111.419C164.917 110.65 164.695 109.902 164.31 109.235C163.926 108.568 163.39 108.001 162.745 107.579Z" fill="#4F4F4F"/>
<Path d="M143.375 123.973V126.409C143.375 127.397 143.716 128.083 144.277 128.407L145.746 129.255C146.098 129.426 146.49 129.498 146.88 129.464C147.27 129.43 147.643 129.29 147.96 129.06L161.46 121.252V111.64L159.991 110.792L146.464 118.6C145.563 119.19 144.814 119.984 144.278 120.918C143.741 121.851 143.432 122.898 143.375 123.973ZM149.494 120.96C149.545 121.136 149.574 121.317 149.58 121.5C149.541 122.222 149.333 122.924 148.972 123.55C148.611 124.176 148.107 124.708 147.501 125.102C147.333 125.201 147.151 125.273 146.961 125.318C146.914 125.142 146.888 124.96 146.885 124.778C146.924 124.056 147.133 123.354 147.494 122.728C147.855 122.103 148.359 121.571 148.964 121.176C149.132 121.085 149.31 121.012 149.494 120.96Z" fill={brandColor}/>
<Path opacity="0.2" d="M145.67 129.201C145.699 129.225 145.729 129.247 145.762 129.265L145.708 129.233L144.288 128.407C143.721 128.094 143.386 127.408 143.386 126.414V123.979C143.422 122.897 143.736 121.842 144.299 120.917L145.768 121.765C145.21 122.692 144.898 123.746 144.86 124.827V127.262C144.821 127.893 145.024 128.515 145.427 129.001C145.5 129.077 145.582 129.144 145.67 129.201Z" fill="black"/>
<Path opacity="0.5" d="M161.46 111.64L147.96 119.448C147.044 120.019 146.289 120.815 145.768 121.759L144.299 120.912C144.82 119.968 145.573 119.173 146.486 118.6L160.013 110.792L161.46 111.64Z" fill="#EDEDED"/>
<Path opacity="0.2" d="M149.58 121.5C149.579 121.305 149.554 121.111 149.504 120.923C150.395 120.68 151.049 121.236 151.049 122.348C151.01 123.069 150.802 123.771 150.442 124.397C150.082 125.022 149.579 125.554 148.975 125.95C148.014 126.49 147.193 126.215 146.966 125.318C147.157 125.276 147.34 125.203 147.506 125.102C148.11 124.706 148.612 124.174 148.973 123.548C149.333 122.923 149.541 122.221 149.58 121.5Z" fill="black"/>
<Path d="M130.907 116.769V119.21C130.907 120.193 131.247 120.884 131.809 121.203L133.277 122.056C133.629 122.224 134.019 122.293 134.407 122.257C134.795 122.221 135.166 122.08 135.481 121.851L148.981 114.037V104.441L147.512 103.588L134.012 111.396C133.109 111.985 132.357 112.779 131.818 113.712C131.279 114.646 130.966 115.693 130.907 116.769ZM137.025 113.74C137.074 113.929 137.1 114.123 137.101 114.318C137.062 115.039 136.853 115.741 136.492 116.367C136.131 116.993 135.627 117.525 135.022 117.919C134.851 118.012 134.669 118.085 134.482 118.135C134.43 117.951 134.405 117.76 134.406 117.568C134.445 116.848 134.653 116.146 135.013 115.52C135.373 114.894 135.876 114.362 136.48 113.967C136.65 113.866 136.833 113.79 137.025 113.74Z" fill={brandColor}/>
<Path opacity="0.2" d="M133.342 122.094H133.315H133.277L131.809 121.236C131.242 120.917 130.907 120.231 130.907 119.238V116.802C130.913 116.282 130.994 115.766 131.15 115.269C131.312 114.738 131.535 114.227 131.814 113.746L133.283 114.588C133.144 114.829 133.019 115.078 132.91 115.334C132.575 116.059 132.391 116.846 132.37 117.645V120.08C132.324 120.707 132.517 121.328 132.91 121.819C133.037 121.935 133.184 122.028 133.342 122.094Z" fill="black"/>
<Path opacity="0.5" d="M148.997 104.441L135.497 112.249C134.58 112.819 133.825 113.615 133.304 114.561L131.836 113.718C132.348 112.774 133.091 111.975 133.996 111.396L147.496 103.588L148.997 104.441Z" fill="#EDEDED"/>
<Path opacity="0.2" d="M137.095 114.313C137.096 114.12 137.073 113.928 137.025 113.741C137.911 113.492 138.569 114.054 138.569 115.166C138.531 115.887 138.323 116.589 137.962 117.215C137.602 117.84 137.1 118.373 136.496 118.768C135.529 119.308 134.714 119.033 134.487 118.131C134.678 118.091 134.861 118.018 135.027 117.915C135.631 117.519 136.132 116.987 136.492 116.361C136.851 115.736 137.058 115.034 137.095 114.313Z" fill="black"/>
<Path d="M135 107.756C134.82 107.757 134.645 107.697 134.503 107.586C134.361 107.476 134.26 107.321 134.217 107.146L132.057 98.6789C132.003 98.4705 132.035 98.2494 132.144 98.064C132.253 97.8787 132.432 97.7444 132.64 97.6907C132.849 97.637 133.07 97.6683 133.255 97.7777C133.44 97.887 133.575 98.0655 133.628 98.2739L135.788 106.747C135.816 106.849 135.823 106.957 135.808 107.062C135.793 107.168 135.758 107.269 135.704 107.361C135.649 107.452 135.577 107.532 135.492 107.595C135.406 107.659 135.309 107.704 135.205 107.729C135.138 107.747 135.069 107.756 135 107.756Z" fill="#D1D1D1"/>
<Path d="M128.92 111.288C128.738 111.289 128.561 111.228 128.417 111.116L120.377 104.76C120.288 104.696 120.213 104.615 120.157 104.521C120.1 104.427 120.063 104.323 120.048 104.215C120.033 104.106 120.04 103.996 120.069 103.89C120.098 103.785 120.148 103.686 120.216 103.6C120.283 103.514 120.368 103.443 120.464 103.391C120.56 103.339 120.666 103.307 120.775 103.297C120.884 103.286 120.994 103.298 121.098 103.332C121.202 103.365 121.298 103.419 121.381 103.491L129.422 109.841C129.59 109.975 129.698 110.17 129.724 110.383C129.749 110.597 129.689 110.811 129.557 110.981C129.481 111.077 129.385 111.156 129.274 111.209C129.164 111.262 129.042 111.29 128.92 111.288Z" fill="#D1D1D1"/>
<Path d="M117.839 119.042C117.624 119.05 117.415 118.972 117.257 118.826C117.1 118.68 117.007 118.477 116.999 118.262C116.991 118.047 117.069 117.838 117.215 117.68C117.362 117.523 117.565 117.43 117.779 117.422L127.181 116.693C127.287 116.684 127.394 116.697 127.495 116.729C127.596 116.762 127.69 116.815 127.771 116.884C127.852 116.953 127.918 117.038 127.966 117.133C128.014 117.228 128.043 117.332 128.05 117.438C128.065 117.652 127.995 117.863 127.856 118.026C127.716 118.189 127.519 118.29 127.305 118.308L117.904 119.037L117.839 119.042Z" fill="#D1D1D1"/>
<Path d="M246.694 104.414C246.51 102.419 246.215 100.436 245.808 98.4738C244.579 93.8713 242.942 89.3876 240.916 85.0764C240.014 83.3538 237.978 80.8428 236.536 78.7206C234.495 75.7236 233.059 74.0442 231.509 72.0084C228.096 67.5426 226.649 67.2834 222.664 67.1484C222.124 68.5686 220.892 74.3898 224.883 79.0932L233.437 88.1112C233.923 88.8942 239.15 97.8312 240.019 101.131C240.17 101.717 240.096 102.339 239.814 102.875C239.131 104.387 238.629 105.975 238.318 107.605C238.064 108.75 237.384 109.657 237.616 109.835C237.903 110.027 238.246 110.116 238.59 110.089C238.934 110.062 239.259 109.919 239.512 109.684C240.122 109.029 240.62 108.277 240.986 107.459C241.146 107.449 241.307 107.472 241.459 107.527C241.61 107.582 241.748 107.668 241.864 107.779C241.98 107.89 242.072 108.024 242.134 108.173C242.196 108.321 242.226 108.481 242.222 108.642C242.271 109.306 241.969 110.23 241.736 111.38C241.693 111.607 241.639 111.866 241.537 112.492C241.448 112.915 241.397 113.345 241.385 113.777C242.465 113.977 243.594 113.318 245.408 111.617C247.045 110.03 247.153 107.945 246.694 104.414Z" fill="#FFA8A7"/>
<Path d="M218.398 64.1138C218.43 63.0338 221.94 60.5066 223.717 57.8174C225.337 55.3226 227.664 48.4646 222.21 46.2722C222.21 46.2722 223.387 42.9836 221.249 41.045C219.11 39.1064 216.232 40.3052 215.779 41.1152C215.505 40.1054 214.912 39.211 214.089 38.565C213.266 37.919 212.256 37.5558 211.21 37.5296C210.188 37.4526 209.173 37.7474 208.352 38.3597C207.53 38.9719 206.957 39.8603 206.739 40.8614C205.876 40.4878 204.911 40.4224 204.005 40.676C203.1 40.9297 202.309 41.487 201.766 42.2546C199.762 45.014 202.419 47.5412 202.419 47.5412C202.074 47.7737 201.799 48.0955 201.624 48.4721C201.448 48.8487 201.377 49.2661 201.42 49.6796C201.577 50.846 202.694 51.1322 202.824 51.7154C202.849 51.8374 202.834 51.9643 202.78 52.0767C202.726 52.1892 202.638 52.2811 202.527 52.3385C202.417 52.396 202.29 52.4157 202.167 52.3949C202.045 52.374 201.932 52.3137 201.847 52.223C201.876 52.3752 201.935 52.5203 202.02 52.6497C202.105 52.7792 202.215 52.8905 202.344 52.9773C202.472 53.0641 202.616 53.1247 202.768 53.1555C202.92 53.1864 203.077 53.187 203.229 53.1572C204.487 53.087 205.61 51.3752 205.61 51.3752L218.398 64.1138Z" fill="#4F4F4F"/>
<Path d="M206.95 45.9268C205.33 46.6288 203.801 49.0966 203.823 55.9978C203.823 61.846 205.637 63.3256 206.523 63.763C207.409 64.2004 209.196 63.9736 210.919 63.709V67.0732C210.919 67.0732 207.803 70.9396 210.595 72.862C217.787 71.6038 218.338 66.8842 218.338 66.8842L218.468 59.551C218.468 59.551 219.456 60.5878 221.168 59.065C222.604 57.8068 223.123 55.6522 222.043 54.4642C220.963 53.2762 219.58 53.1844 218.327 54.5074C218.327 54.5074 216.032 54.6586 212.582 52.4932C209.131 50.3278 207.9 48.13 206.95 45.9268Z" fill="#FFA8A7"/>
<Path d="M211.091 59.6589C211.099 59.7705 211.084 59.8823 211.047 59.988C211.011 60.0937 210.954 60.1911 210.88 60.2746C210.805 60.358 210.715 60.4258 210.614 60.474C210.513 60.5222 210.404 60.5498 210.292 60.5553C210.119 60.5693 209.946 60.531 209.795 60.4456C209.643 60.3601 209.521 60.2313 209.444 60.0758C209.367 59.9203 209.338 59.7453 209.361 59.5732C209.384 59.401 209.458 59.2398 209.574 59.1102C209.689 58.9806 209.841 58.8885 210.009 58.8459C210.178 58.8033 210.355 58.8121 210.518 58.8711C210.681 58.9302 210.823 59.0368 210.925 59.1772C211.028 59.3176 211.085 59.4854 211.091 59.6589Z" fill="#B16668"/>
<Path d="M206.647 54C206.646 54.1521 206.6 54.3006 206.515 54.4269C206.431 54.5533 206.311 54.6521 206.17 54.7109C206.03 54.7698 205.876 54.7862 205.726 54.7581C205.577 54.7301 205.439 54.6587 205.329 54.553C205.22 54.4472 205.144 54.3117 205.111 54.1632C205.078 54.0147 205.089 53.8597 205.143 53.7175C205.197 53.5753 205.292 53.4521 205.415 53.3631C205.538 53.2741 205.685 53.2233 205.837 53.217C205.942 53.2148 206.046 53.2334 206.143 53.2717C206.241 53.3099 206.33 53.3671 206.405 53.4399C206.48 53.5126 206.541 53.5996 206.582 53.6957C206.624 53.7919 206.646 53.8953 206.647 54Z" fill="#4F4F4F"/>
<Path d="M212.625 54.3558C212.632 54.4674 212.617 54.5792 212.581 54.6849C212.545 54.7906 212.488 54.888 212.413 54.9714C212.339 55.0549 212.249 55.1227 212.148 55.1709C212.047 55.2191 211.937 55.2467 211.826 55.2522C211.6 55.2537 211.383 55.1661 211.221 55.0084C211.059 54.8507 210.966 54.6357 210.962 54.4098C210.958 54.3006 210.976 54.1918 211.015 54.0895C211.053 53.9873 211.112 53.8936 211.186 53.8139C211.261 53.7342 211.351 53.6699 211.45 53.6249C211.55 53.5798 211.657 53.5548 211.766 53.5512C211.876 53.5477 211.984 53.5657 212.087 53.6042C212.189 53.6427 212.283 53.701 212.362 53.7757C212.442 53.8504 212.506 53.9401 212.551 54.0396C212.596 54.1392 212.621 54.2466 212.625 54.3558Z" fill="#4F4F4F"/>
<Path d="M206.107 50.9053L204.46 51.8719C204.519 51.9832 204.6 52.0813 204.698 52.1599C204.797 52.2386 204.91 52.2962 205.032 52.3291C205.153 52.362 205.281 52.3696 205.405 52.3513C205.53 52.333 205.649 52.2893 205.756 52.2229C205.973 52.0904 206.13 51.8796 206.195 51.6343C206.261 51.389 206.229 51.1279 206.107 50.9053Z" fill="#4F4F4F"/>
<Path d="M218.36 53.5566V56.7966C218.152 56.8019 217.945 56.7646 217.753 56.6871C217.56 56.6095 217.385 56.4933 217.239 56.3455C217.092 56.1978 216.978 56.0218 216.902 55.8282C216.827 55.6346 216.792 55.4275 216.799 55.2198C216.801 54.7967 216.963 54.3899 217.252 54.0814C217.542 53.7728 217.938 53.5853 218.36 53.5566Z" fill="#4F4F4F"/>
<Path d="M208.775 53.2275L208.445 57.8931L205.983 57.3153L208.775 53.2275Z" fill="#F28F8F"/>
<Path d="M210.94 63.7194C212.749 63.5088 216.486 62.472 217.096 60.9492C216.854 61.7121 216.388 62.3841 215.757 62.877C214.628 63.849 210.935 64.8534 210.935 64.8534L210.94 63.7194Z" fill="#F28F8F"/>
<Path d="M232.686 27.6371C233.375 27.9001 234.021 28.2641 234.603 28.7171C235.167 29.1291 235.651 29.6395 236.034 30.2237C236.398 30.7857 236.637 31.4191 236.736 32.0813C236.833 32.7881 236.746 33.5081 236.482 34.1711C236.294 34.7019 236.002 35.1901 235.624 35.6075C235.286 35.9634 234.898 36.2689 234.473 36.5147C234.06 36.7509 233.626 36.9497 233.177 37.1087L231.903 37.5677C231.528 37.7031 231.166 37.8731 230.823 38.0753C230.499 38.2381 230.228 38.4889 230.04 38.7989C229.954 38.9436 229.831 39.0629 229.684 39.1445C229.613 39.1833 229.535 39.2059 229.454 39.2106C229.374 39.2152 229.294 39.2019 229.219 39.1715L227.534 38.5397C227.454 38.5101 227.381 38.4647 227.319 38.4063C227.257 38.3479 227.207 38.2775 227.173 38.1995C227.135 38.1248 227.116 38.0426 227.116 37.9592C227.116 37.8758 227.135 37.7936 227.173 37.7189C227.389 37.1993 227.709 36.729 228.112 36.3365C228.478 35.9925 228.886 35.6967 229.327 35.4563C229.753 35.2278 230.197 35.0363 230.656 34.8839C231.109 34.7327 231.53 34.5869 231.925 34.4357C232.281 34.305 232.623 34.1385 232.945 33.9389C233.223 33.7631 233.435 33.5014 233.55 33.1937C233.656 32.9242 233.695 32.6327 233.663 32.3447C233.631 32.0567 233.529 31.7809 233.366 31.5413C232.96 30.9512 232.369 30.5126 231.687 30.2939C231.093 30.0574 230.44 30.0109 229.818 30.1608C229.196 30.3107 228.636 30.6496 228.215 31.1309C228.107 31.2447 227.981 31.3396 227.842 31.4117C227.692 31.4586 227.53 31.4471 227.389 31.3793L225.596 30.7043C225.532 30.6821 225.473 30.6472 225.423 30.6018C225.373 30.5563 225.332 30.5012 225.304 30.4397C225.273 30.3767 225.257 30.3074 225.257 30.2372C225.257 30.167 225.273 30.0977 225.304 30.0347C225.542 29.4841 225.913 29.0015 226.384 28.6307C226.909 28.1943 227.507 27.8543 228.15 27.6263C228.857 27.3766 229.599 27.2417 230.348 27.2267C231.146 27.2116 231.94 27.3509 232.686 27.6371ZM228.841 40.5431C228.92 40.5711 228.992 40.6153 229.052 40.673C229.113 40.7307 229.16 40.8005 229.192 40.8779C229.225 40.9546 229.243 41.0373 229.243 41.1209C229.243 41.2045 229.225 41.2872 229.192 41.3639L228.458 43.3133C228.43 43.3921 228.386 43.464 228.328 43.5245C228.27 43.585 228.2 43.6326 228.123 43.6643C228.046 43.6976 227.964 43.7148 227.88 43.7148C227.796 43.7148 227.714 43.6976 227.637 43.6643L225.731 42.9461C225.652 42.9181 225.58 42.8738 225.52 42.8162C225.459 42.7585 225.411 42.6887 225.38 42.6113C225.346 42.5346 225.329 42.4519 225.329 42.3683C225.329 42.2847 225.346 42.202 225.38 42.1253L226.114 40.1759C226.143 40.0969 226.187 40.0246 226.245 39.9634C226.303 39.9021 226.372 39.8531 226.449 39.8195C226.526 39.7874 226.609 39.7709 226.692 39.7709C226.775 39.7709 226.858 39.7874 226.935 39.8195L228.841 40.5431Z" fill={brandColor}/>
<Path d="M233.62 50.9107C233.677 50.966 233.721 51.032 233.752 51.1048C233.782 51.1775 233.798 51.2557 233.798 51.3346C233.798 51.4135 233.782 51.4917 233.752 51.5645C233.721 51.6373 233.677 51.7032 233.62 51.7585L232.27 53.1841C232.216 53.2416 232.151 53.2876 232.078 53.3191C232.006 53.3507 231.928 53.3672 231.849 53.3677C231.77 53.3706 231.691 53.3577 231.617 53.3299C231.543 53.3021 231.475 53.2599 231.417 53.2057L230.04 51.8827C229.982 51.8286 229.936 51.7634 229.905 51.691C229.873 51.6185 229.857 51.5405 229.856 51.4615C229.852 51.3822 229.865 51.303 229.892 51.2286C229.92 51.1543 229.963 51.0865 230.018 51.0295L231.374 49.6093C231.487 49.4982 231.639 49.4359 231.798 49.4359C231.956 49.4359 232.108 49.4982 232.222 49.6093L233.62 50.9107ZM241.72 41.1205C242.222 41.5963 242.653 42.1419 243 42.7405C243.334 43.3078 243.566 43.9292 243.686 44.5765C243.787 45.197 243.756 45.8319 243.594 46.4395C243.422 47.0144 243.132 47.547 242.742 48.0035C242.352 48.46 241.872 48.8304 241.331 49.0909C240.909 49.2774 240.461 49.4011 240.003 49.4581C239.557 49.5083 239.107 49.521 238.658 49.4959L237.384 49.4257C237.004 49.4052 236.623 49.4178 236.245 49.4635C235.906 49.5009 235.584 49.6318 235.316 49.8415C235.189 49.9375 235.037 49.9956 234.878 50.0089C234.803 50.0174 234.726 50.0087 234.654 49.9835C234.582 49.9582 234.516 49.9171 234.463 49.8631L233.237 48.6967C233.119 48.5854 233.049 48.4322 233.042 48.2701C233.035 48.1903 233.046 48.1099 233.076 48.0356C233.106 47.9613 233.154 47.8954 233.215 47.8435C233.591 47.4694 234.04 47.1755 234.533 46.9795C234.976 46.8148 235.439 46.7077 235.91 46.6609C236.364 46.6232 236.821 46.6232 237.276 46.6609C237.726 46.7005 238.147 46.7275 238.54 46.7419C238.901 46.7601 239.263 46.7402 239.62 46.6825C239.927 46.6347 240.21 46.4866 240.424 46.2613C240.614 46.0653 240.753 45.8264 240.83 45.5651C240.907 45.3037 240.92 45.0275 240.867 44.7601C240.733 44.0977 240.381 43.499 239.868 43.0591C239.437 42.6373 238.886 42.359 238.29 42.2623C237.695 42.1657 237.084 42.2553 236.542 42.5191C236.408 42.5777 236.266 42.6125 236.12 42.6217C236.047 42.6173 235.974 42.5977 235.908 42.5643C235.843 42.5309 235.784 42.4842 235.737 42.4273L234.43 41.1799C234.336 41.0948 234.278 40.977 234.268 40.8505C234.265 40.7837 234.276 40.717 234.3 40.6546C234.324 40.5923 234.361 40.5357 234.409 40.4887C234.817 40.1003 235.314 39.8167 235.856 39.6625C236.472 39.4784 237.115 39.4034 237.757 39.4411C238.463 39.4841 239.158 39.641 239.814 39.9055C240.516 40.1823 241.157 40.5952 241.699 41.1205H241.72Z" fill={brandColor}/>
<G opacity="0.6">
<Path d="M233.62 50.9107C233.677 50.966 233.721 51.032 233.752 51.1048C233.782 51.1775 233.798 51.2557 233.798 51.3346C233.798 51.4135 233.782 51.4917 233.752 51.5645C233.721 51.6373 233.677 51.7032 233.62 51.7585L232.27 53.1841C232.216 53.2416 232.151 53.2876 232.078 53.3191C232.006 53.3507 231.928 53.3672 231.849 53.3677C231.77 53.3706 231.691 53.3577 231.617 53.3299C231.543 53.3021 231.475 53.2599 231.417 53.2057L230.04 51.8827C229.982 51.8286 229.936 51.7634 229.905 51.691C229.873 51.6185 229.857 51.5405 229.856 51.4615C229.852 51.3822 229.865 51.303 229.892 51.2286C229.92 51.1543 229.963 51.0865 230.018 51.0295L231.374 49.6093C231.487 49.4982 231.639 49.4359 231.798 49.4359C231.956 49.4359 232.108 49.4982 232.222 49.6093L233.62 50.9107ZM241.72 41.1205C242.222 41.5963 242.653 42.1419 243 42.7405C243.334 43.3078 243.566 43.9292 243.686 44.5765C243.787 45.197 243.756 45.8319 243.594 46.4395C243.422 47.0144 243.132 47.547 242.742 48.0035C242.352 48.46 241.872 48.8304 241.331 49.0909C240.909 49.2774 240.461 49.4011 240.003 49.4581C239.557 49.5083 239.107 49.521 238.658 49.4959L237.384 49.4257C237.004 49.4052 236.623 49.4178 236.245 49.4635C235.906 49.5009 235.584 49.6318 235.316 49.8415C235.189 49.9375 235.037 49.9956 234.878 50.0089C234.803 50.0174 234.726 50.0087 234.654 49.9835C234.582 49.9582 234.516 49.9171 234.463 49.8631L233.237 48.6967C233.119 48.5854 233.049 48.4322 233.042 48.2701C233.035 48.1903 233.046 48.1099 233.076 48.0356C233.106 47.9613 233.154 47.8954 233.215 47.8435C233.591 47.4694 234.04 47.1755 234.533 46.9795C234.976 46.8148 235.439 46.7077 235.91 46.6609C236.364 46.6232 236.821 46.6232 237.276 46.6609C237.726 46.7005 238.147 46.7275 238.54 46.7419C238.901 46.7601 239.263 46.7402 239.62 46.6825C239.927 46.6347 240.21 46.4866 240.424 46.2613C240.614 46.0653 240.753 45.8264 240.83 45.5651C240.907 45.3037 240.92 45.0275 240.867 44.7601C240.733 44.0977 240.381 43.499 239.868 43.0591C239.437 42.6373 238.886 42.359 238.29 42.2623C237.695 42.1657 237.084 42.2553 236.542 42.5191C236.408 42.5777 236.266 42.6125 236.12 42.6217C236.047 42.6173 235.974 42.5977 235.908 42.5643C235.843 42.5309 235.784 42.4842 235.737 42.4273L234.43 41.1799C234.336 41.0948 234.278 40.977 234.268 40.8505C234.265 40.7837 234.276 40.717 234.3 40.6546C234.324 40.5923 234.361 40.5357 234.409 40.4887C234.817 40.1003 235.314 39.8167 235.856 39.6625C236.472 39.4784 237.115 39.4034 237.757 39.4411C238.463 39.4841 239.158 39.641 239.814 39.9055C240.516 40.1823 241.157 40.5952 241.699 41.1205H241.72Z" fill="#EDEDED"/>
</G>
<Path d="M41.4774 186.684C43.1892 187.726 45.4626 187.764 47.6064 187.013L49.2264 175.673L41.6664 173.74L41.4774 186.684Z" fill="#FFA8A7"/>
<Path d="M53.676 197.538C53.865 197.732 53.7516 199.158 53.5194 199.476C53.2872 199.795 51.9858 200.875 49.5882 200.918C47.304 200.956 45.2682 200.54 43.9938 199.617C42.7194 198.693 42.1092 197.727 42.0498 196.42C41.9904 195.113 42.2064 193.877 41.6448 192.845C41.0832 191.814 40.4082 190.95 40.2354 190.442C40.0325 189.523 40.0325 188.57 40.2354 187.65L53.676 197.538Z" fill="#4F4F4F"/>
<Path d="M48.1302 186.538C48.1408 187.031 48.2097 187.52 48.3354 187.996C48.6298 189.017 49.0449 190 49.572 190.923C49.8341 191.405 50.1281 191.868 50.4522 192.311C51.0948 193.169 51.9156 193.888 52.6122 194.714C53.3516 195.497 53.7963 196.512 53.8704 197.587C53.8704 199.379 51.8994 199.882 50.3928 200.065C48.7556 200.265 47.0945 200.093 45.5328 199.563C44.7154 199.302 43.9908 198.81 43.4458 198.147C42.9008 197.484 42.5586 196.679 42.4602 195.826C42.4008 195.324 42.4602 194.822 42.4278 194.32C42.2933 193.167 41.8738 192.067 41.2074 191.117C40.8199 190.568 40.4939 189.978 40.2354 189.357C39.825 188.228 40.2678 187.003 40.6242 185.917C40.932 184.983 41.1642 183.854 41.5098 183.962C41.5098 184.151 41.5098 184.573 41.5098 184.573C41.607 184.783 41.8446 184.934 41.904 185.183C41.96 185.439 42.0377 185.69 42.1362 185.933C42.2832 186.309 42.5437 186.63 42.8814 186.851C42.9408 186.176 43.0002 185.501 43.0542 184.832C43.0388 184.725 43.048 184.617 43.0808 184.514C43.1137 184.412 43.1695 184.319 43.2439 184.241C43.3184 184.163 43.4095 184.104 43.5105 184.067C43.6114 184.03 43.7194 184.016 43.8264 184.027C45.0931 183.795 46.3876 183.757 47.6658 183.914C47.762 183.921 47.856 183.947 47.9421 183.991C48.0283 184.034 48.105 184.094 48.168 184.168C48.2339 184.311 48.2546 184.471 48.2274 184.627C48.1605 185.262 48.1281 185.9 48.1302 186.538Z" fill={brandColor}/>
<Path opacity="0.2" d="M48.1302 186.538C48.1408 187.031 48.2097 187.52 48.3354 187.996C48.6298 189.017 49.0449 190 49.572 190.923C49.8341 191.405 50.1281 191.868 50.4522 192.311C51.0948 193.169 51.9156 193.888 52.6122 194.714C53.3516 195.497 53.7963 196.512 53.8704 197.587C53.8704 199.379 51.8994 199.882 50.3928 200.065C48.7556 200.265 47.0945 200.093 45.5328 199.563C44.7154 199.302 43.9908 198.81 43.4458 198.147C42.9008 197.484 42.5586 196.679 42.4602 195.826C42.4008 195.324 42.4602 194.822 42.4278 194.32C42.2933 193.167 41.8738 192.067 41.2074 191.117C40.8199 190.568 40.4939 189.978 40.2354 189.357C39.825 188.228 40.2678 187.003 40.6242 185.917C40.932 184.983 41.1642 183.854 41.5098 183.962C41.5098 184.151 41.5098 184.573 41.5098 184.573C41.607 184.783 41.8446 184.934 41.904 185.183C41.96 185.439 42.0377 185.69 42.1362 185.933C42.2832 186.309 42.5437 186.63 42.8814 186.851C42.9408 186.176 43.0002 185.501 43.0542 184.832C43.0388 184.725 43.048 184.617 43.0808 184.514C43.1137 184.412 43.1695 184.319 43.2439 184.241C43.3184 184.163 43.4095 184.104 43.5105 184.067C43.6114 184.03 43.7194 184.016 43.8264 184.027C45.0931 183.795 46.3876 183.757 47.6658 183.914C47.762 183.921 47.856 183.947 47.9421 183.991C48.0283 184.034 48.105 184.094 48.168 184.168C48.2339 184.311 48.2546 184.471 48.2274 184.627C48.1605 185.262 48.1281 185.9 48.1302 186.538Z" fill="black"/>
<Path d="M49.7933 191.311C49.1561 190.771 47.6657 190.69 46.8449 190.733C46.0134 190.761 45.2021 190.997 44.4851 191.419C44.3792 191.484 44.2543 191.51 44.1314 191.493C44.0084 191.476 43.895 191.418 43.8101 191.327C43.7603 191.275 43.7225 191.212 43.6995 191.143C43.6766 191.074 43.6689 191.001 43.6772 190.929C43.6854 190.857 43.7093 190.788 43.7472 190.726C43.7851 190.664 43.8361 190.611 43.8966 190.571C44.6901 190.054 45.6119 189.768 46.5588 189.745C48.6 189.713 49.1399 190.08 49.1399 190.08C49.1399 190.08 50.0255 190.728 49.7933 191.311Z" fill="#4F4F4F"/>
<Path d="M51.2244 193.223C50.4144 192.683 48.7728 192.683 47.952 192.71C47.1357 192.749 46.344 193.002 45.657 193.445C45.5505 193.511 45.4244 193.538 45.3003 193.521C45.1762 193.504 45.0617 193.445 44.9766 193.353C44.926 193.3 44.8878 193.237 44.8647 193.168C44.8416 193.099 44.8342 193.026 44.843 192.953C44.8518 192.881 44.8766 192.811 44.9156 192.75C44.9545 192.688 45.0067 192.636 45.0684 192.597C45.8665 192.051 46.8021 191.74 47.7684 191.701C49.7826 191.663 50.2848 192.106 50.2848 192.106C50.5163 192.208 50.7214 192.362 50.8843 192.555C51.0471 192.749 51.1635 192.978 51.2244 193.223Z" fill="#4F4F4F"/>
<Path d="M45.8621 187.786C46.7149 187.683 47.5797 187.802 48.3731 188.131C48.7133 188.353 48.9131 188.92 48.6809 189.049C47.9806 188.724 47.2107 188.578 46.4399 188.623C45.6853 188.656 44.9419 188.818 44.2421 189.103C44.0639 189.168 43.8587 189.265 43.7021 189.352C43.6445 189.381 43.5813 189.398 43.5166 189.402C43.4519 189.406 43.387 189.397 43.3262 189.374C43.2653 189.352 43.2097 189.318 43.1629 189.273C43.1161 189.228 43.0791 189.174 43.0541 189.114C43.0203 189.014 43.0222 188.906 43.0597 188.807C43.0971 188.708 43.1677 188.626 43.2593 188.574C44.061 188.129 44.9483 187.86 45.8621 187.786Z" fill="#4F4F4F"/>
<Path d="M62.7857 182.424C64.1033 185.723 66.1661 184.708 69.3089 182.807L69.7841 171.543L61.7867 170.803L62.7857 182.424Z" fill="#FFA8A7"/>
<Path d="M81.3725 190.366C81.5184 190.896 81.4566 191.462 81.1997 191.948C80.9513 192.402 78.4511 193.644 75.1841 193.244C72.7618 192.946 70.464 192.002 68.5313 190.512C67.3271 189.616 66.0365 189.394 64.4165 189.211C62.7965 189.027 61.5815 188.465 61.2629 187.688C60.9443 186.91 61.4303 185.625 61.4303 185.625L81.3725 190.366Z" fill="#4F4F4F"/>
<Path d="M68.6502 179.982C68.9454 179.92 69.2359 179.837 69.5196 179.734C69.6781 179.675 69.8524 179.675 70.011 179.734C70.2162 179.826 70.281 180.074 70.3296 180.274C70.3757 180.762 70.4697 181.245 70.6104 181.716C70.8313 182.106 71.1245 182.45 71.4744 182.731C72.2526 183.427 73.1014 184.041 74.007 184.561C75.0492 185.199 76.0752 185.701 77.1498 186.257C78.2244 186.813 79.731 187.213 80.5842 187.877C81.8208 188.817 81.8694 191.004 80.3574 191.781C79.056 192.456 75.6864 193.083 72.2574 191.905C70.3836 191.263 68.3856 189.119 65.9016 188.79C64.3194 188.584 62.2134 188.336 61.2576 187.078C60.912 186.538 61.2144 184.972 61.4952 183.141C61.749 181.521 61.9812 178.929 62.505 179.102L62.5428 179.599L63.18 180.36C63.3195 180.509 63.4674 180.649 63.6228 180.781C63.7933 180.981 63.9735 181.172 64.1628 181.354C64.4195 181.574 64.7386 181.708 65.0754 181.737C65.235 181.747 65.3942 181.712 65.5344 181.635C65.8044 181.483 65.8422 181.127 66.0744 180.906C66.3255 180.647 66.6269 180.443 66.96 180.306C67.4225 180.141 67.9062 180.043 68.3964 180.015C68.4816 180.009 68.5663 179.998 68.6502 179.982Z" fill={brandColor}/>
<Path opacity="0.2" d="M68.6502 179.982C68.9454 179.92 69.2359 179.837 69.5196 179.734C69.6781 179.675 69.8524 179.675 70.011 179.734C70.2162 179.826 70.281 180.074 70.3296 180.274C70.3757 180.762 70.4697 181.245 70.6104 181.716C70.8313 182.106 71.1245 182.45 71.4744 182.731C72.2526 183.427 73.1014 184.041 74.007 184.561C75.0492 185.199 76.0752 185.701 77.1498 186.257C78.2244 186.813 79.731 187.213 80.5842 187.877C81.8208 188.817 81.8694 191.004 80.3574 191.781C79.056 192.456 75.6864 193.083 72.2574 191.905C70.3836 191.263 68.3856 189.119 65.9016 188.79C64.3194 188.584 62.2134 188.336 61.2576 187.078C60.912 186.538 61.2144 184.972 61.4952 183.141C61.749 181.521 61.9812 178.929 62.505 179.102L62.5428 179.599L63.18 180.36C63.3195 180.509 63.4674 180.649 63.6228 180.781C63.7933 180.981 63.9735 181.172 64.1628 181.354C64.4195 181.574 64.7386 181.708 65.0754 181.737C65.235 181.747 65.3942 181.712 65.5344 181.635C65.8044 181.483 65.8422 181.127 66.0744 180.906C66.3255 180.647 66.6269 180.443 66.96 180.306C67.4225 180.141 67.9062 180.043 68.3964 180.015C68.4816 180.009 68.5663 179.998 68.6502 179.982Z" fill="black"/>
<Path d="M72.5759 183.6C72.472 183.376 72.314 183.181 72.116 183.033C71.9181 182.885 71.6864 182.789 71.4419 182.752C70.7291 182.579 69.4277 183.044 68.6015 183.654C68.5231 183.711 68.4598 183.787 68.4172 183.874C68.3746 183.961 68.354 184.057 68.3572 184.154C68.3604 184.251 68.3873 184.346 68.4355 184.43C68.4838 184.514 68.5519 184.585 68.6339 184.637C68.738 184.7 68.8586 184.73 68.98 184.723C69.1013 184.716 69.2179 184.673 69.3143 184.599C70.2279 183.85 71.3997 183.491 72.5759 183.6Z" fill="#4F4F4F"/>
<Path d="M74.7414 184.988C74.5958 184.758 74.3972 184.567 74.1623 184.429C73.9274 184.292 73.663 184.213 73.3914 184.199C72.2773 184.188 71.1884 184.531 70.281 185.177C70.2041 185.23 70.1413 185.301 70.0979 185.384C70.0545 185.467 70.0319 185.559 70.0319 185.652C70.0319 185.746 70.0545 185.838 70.0979 185.92C70.1413 186.003 70.2041 186.074 70.281 186.127C70.382 186.188 70.4994 186.217 70.6171 186.209C70.7349 186.201 70.8475 186.158 70.9398 186.084C71.4499 185.627 72.0568 185.291 72.7151 185.101C73.3734 184.911 74.0661 184.872 74.7414 184.988Z" fill="#4F4F4F"/>
<Path d="M77.1498 186.252C76.9815 186.037 76.769 185.862 76.5267 185.737C76.2844 185.612 76.0181 185.541 75.7458 185.528C74.6706 185.537 73.6256 185.885 72.7596 186.522C72.6845 186.578 72.624 186.651 72.5834 186.735C72.5428 186.819 72.5232 186.912 72.5264 187.006C72.5296 187.099 72.5554 187.19 72.6017 187.272C72.6479 187.353 72.7132 187.422 72.792 187.472C72.89 187.538 73.007 187.571 73.125 187.564C73.2431 187.557 73.3556 187.511 73.4454 187.435C73.9274 186.962 74.5136 186.608 75.157 186.403C75.8003 186.197 76.4828 186.146 77.1498 186.252Z" fill="#4F4F4F"/>
<Path d="M41.2668 156.282C41.5098 150.844 42.6654 148.014 42.8274 146.508C42.8274 146.508 43.2702 116.592 43.9992 107.514L70.7832 106.375C71.1774 116.095 71.5338 142.209 71.3232 145.665C71.1234 148.976 69.7788 177.687 69.7788 177.687C65.9988 178.87 61.965 177.147 61.965 177.147C61.965 177.147 59.7186 160.812 59.3514 157.211C59.0907 153.971 59.174 150.713 59.5998 147.491L57.888 124.233C57.888 124.233 55.8198 142.269 54.7992 149.073C53.6328 156.854 48.6 180.976 48.6 180.976C44.982 181.878 41.4612 180.317 41.4612 180.317C41.4612 180.317 40.9104 164.16 41.2668 156.282Z" fill="#4F4F4F"/>
<Path d="M57.8934 124.254L58.401 121.047C59.9616 120.814 63.9144 118.347 66.2526 116.187C64.587 118.707 62.3334 120.784 59.6862 122.24L59.6052 147.501L57.8934 124.254Z" fill="#4F4F4F"/>
<Path d="M68.8769 90.6174C67.0571 86.4648 63.9251 79.4718 63.9251 79.4718L63.1313 68.1318C64.29 68.1688 65.4457 68.2715 66.5927 68.4396C68.2775 68.7042 70.9505 70.3134 72.1709 73.3482C73.0835 75.6 77.8247 89.3376 77.8247 89.3376L86.0867 84.9852C88.2035 83.6406 88.9541 81.4104 90.3041 80.1252C91.6541 78.84 93.0041 78.6456 94.4999 77.6142C95.9957 76.5828 96.5843 75.7566 96.9623 76.788C97.3403 77.8194 95.6663 79.4016 95.3423 79.7958C95.0183 80.19 93.3929 81.0324 95.4665 81.1404C97.5401 81.2484 101.736 79.2288 102.74 78.8832C103.745 78.5376 103.658 79.731 103.135 80.4708C102.611 81.2106 102.557 83.3814 101.682 84.5964C100.753 85.8924 100.251 86.4486 98.2583 87.2208C96.4061 87.9336 92.5667 88.1172 90.5903 89.2566C88.6139 90.396 83.8295 94.7214 80.6381 96.9408C76.3559 99.9216 73.9475 100.116 72.2681 97.74C70.5887 95.364 69.5195 92.0808 68.8769 90.6174Z" fill="#FFA8A7"/>
<Path d="M62.0135 67.8889C64.8215 67.6729 68.1318 67.8457 69.9623 69.5089C71.4257 70.8427 71.9766 71.6689 73.6073 76.2805C74.6873 79.3747 76.9985 86.5027 76.9985 86.5027C73.8253 87.2186 70.9776 88.9633 68.8985 91.4653L63.6335 79.6339L62.0135 67.8889Z" fill="#D1D1D1"/>
<Path d="M77.8247 89.3111C76.4017 89.815 75.1773 90.7612 74.3309 92.0111C74.3309 92.0111 74.5307 89.8511 77.5709 88.5605L77.8247 89.3111Z" fill="#F28F8F"/>
<Path d="M55.2906 67.3814C53.9605 67.3265 52.6298 67.4722 51.3432 67.8134C48.8754 68.4668 44.4528 69.7088 44.4528 69.7088C43.0488 70.4378 42.5034 72.8678 42.1848 74.2664C41.1696 78.743 43.8048 88.8464 44.2098 92.783C44.6148 96.7196 43.74 108.778 43.74 108.778C46.7586 112.277 63.1152 114.599 71.0802 108.778C71.0802 108.778 71.4258 81.092 70.6428 77.1176C69.4548 71.102 67.689 68.2454 61.4628 67.8836L55.2906 67.3814Z" fill="#EDEDED"/>
<Path d="M58.7844 52.5318L57.0078 53.5092C56.8849 53.2646 56.8595 52.9824 56.9366 52.7198C57.0138 52.4571 57.1879 52.2336 57.4236 52.0944C57.541 52.0306 57.6701 51.9913 57.8032 51.9789C57.9362 51.9665 58.0704 51.9811 58.1975 52.022C58.3247 52.0629 58.4423 52.1292 58.5432 52.2168C58.6441 52.3044 58.7261 52.4116 58.7844 52.5318Z" fill="#4F4F4F"/>
<Path d="M66.5118 53.2437L64.8918 51.9963C64.9679 51.8868 65.0655 51.7939 65.1787 51.7232C65.2919 51.6526 65.4182 51.6058 65.5501 51.5856C65.6819 51.5654 65.8165 51.5722 65.9457 51.6057C66.0748 51.6392 66.1958 51.6986 66.3012 51.7803C66.5158 51.9518 66.657 52.1985 66.6961 52.4704C66.7353 52.7422 66.6693 53.0188 66.5118 53.2437Z" fill="#4F4F4F"/>
<Path d="M50.6195 46.8779C50.6195 46.8779 48.708 47.1425 48.006 48.6005C47.4012 49.8533 47.6172 52.8773 48.4326 56.1605C48.8934 58.2908 49.5813 60.3654 50.4845 62.3489C50.8036 62.9109 51.3251 63.33 51.9426 63.5207L51.8399 59.6003L51.6995 56.9003C51.6995 56.9003 53.4438 54.5135 53.6382 52.5803C53.8866 50.0639 53.3573 49.0325 53.3573 49.0325L50.6195 46.8779Z" fill="#4F4F4F"/>
<Path d="M53.703 50.6574C53.7101 52.5923 54.4845 54.4454 55.8563 55.8101C57.228 57.1747 59.085 57.9395 61.02 57.9366C65.0484 57.9366 68.0724 54.6156 68.04 50.5818C68.0076 46.548 64.9836 43.3188 60.9498 43.335C59.0191 43.3493 57.1727 44.1277 55.8146 45.5C54.4565 46.8723 53.6972 48.7267 53.703 50.6574Z" fill="#4F4F4F"/>
<Path d="M51.84 56.4406C51.1812 57.013 50.6465 55.5388 50.0957 54.961C49.5449 54.3832 47.7359 53.6056 46.8557 55.501C45.9755 57.3964 47.6441 60.145 49.0157 60.6742C49.4298 60.831 49.8846 60.8438 50.3068 60.7106C50.729 60.5774 51.0941 60.3059 51.3432 59.9398V68.5798C53.4222 72.3274 57.0888 72.2086 59.049 71.998C61.0092 71.7874 61.4358 69.7516 60.0048 68.11V65.41C61.0939 65.5809 62.1983 65.6334 63.2988 65.5666C65.0916 65.2858 65.9988 63.9466 66.5388 61.9864C67.4028 58.8598 67.7538 53.611 66.5388 47.5468C64.53 45.9916 57.564 46.2508 53.3466 48.9238C53.676 54.3616 52.4664 55.8736 51.84 56.4406Z" fill="#FFA8A7"/>
<Path d="M66.8952 44.5447C67.1665 43.419 67.2881 42.2624 67.257 41.1049C67.257 40.6513 67.1436 40.1005 66.717 39.9277C66.2904 39.7549 65.8692 40.0681 65.502 40.3165C63.9468 41.3641 62.0136 41.6611 60.1398 41.7637C56.8998 41.9419 51.948 41.7313 50.301 45.2791C49.842 46.2619 49.761 47.2987 50.6682 47.9791C51.477 48.5209 52.4019 48.865 53.3682 48.9835C54.9882 49.2697 56.6082 49.6261 58.2714 49.8475C59.9346 50.0689 61.911 50.2849 63.558 49.7773C64.9458 49.3507 66.3552 48.9835 67.3866 47.8819C68.2806 46.9213 68.7849 45.6624 68.8014 44.3503C68.8014 44.1667 68.7636 43.9345 68.58 43.8859C68.4883 43.8744 68.3953 43.8933 68.3154 43.9399L66.8952 44.5447Z" fill="#4F4F4F"/>
<Path d="M59.9886 65.4696C59.9886 65.4696 55.9818 64.6758 54.5886 63.936C53.7633 63.5085 53.0859 62.8424 52.6446 62.0244C52.8498 62.8415 53.2171 63.6091 53.7246 64.2816C54.756 65.5884 59.9778 66.5334 59.9778 66.5334L59.9886 65.4696Z" fill="#F28F8F"/>
<Path d="M59.184 55.1827C59.1787 55.3598 59.1213 55.5314 59.0191 55.6761C58.9168 55.8209 58.7742 55.9322 58.609 55.9964C58.4438 56.0605 58.2634 56.0745 58.0903 56.0368C57.9172 55.999 57.759 55.911 57.6356 55.7839C57.5122 55.6568 57.4289 55.4961 57.3963 55.3219C57.3636 55.1478 57.383 54.9679 57.4519 54.8047C57.5209 54.6414 57.6364 54.5022 57.7841 54.4042C57.9318 54.3063 58.105 54.254 58.2822 54.2539C58.5247 54.2582 58.7557 54.3582 58.9247 54.5323C59.0937 54.7063 59.1869 54.9402 59.184 55.1827Z" fill="#4F4F4F"/>
<Path d="M60.4799 61.4197C60.4843 61.648 60.3981 61.8687 60.2403 62.0336C60.0824 62.1985 59.8658 62.2943 59.6375 62.2999C59.4079 62.2957 59.1893 62.2007 59.0294 62.0358C58.8695 61.8709 58.7814 61.6494 58.7843 61.4197C58.7822 61.307 58.8023 61.1949 58.8435 61.0899C58.8846 60.9849 58.9461 60.889 59.0243 60.8078C59.1025 60.7266 59.196 60.6615 59.2994 60.6164C59.4027 60.5713 59.514 60.547 59.6267 60.5449C59.8554 60.5492 60.0732 60.6434 60.2329 60.8071C60.3927 60.9709 60.4814 61.191 60.4799 61.4197Z" fill="#B16668"/>
<Path d="M58.05 52.3473L56.1924 53.5191C56.0391 53.2641 55.9906 52.9596 56.0571 52.6697C56.1235 52.3797 56.2998 52.1267 56.5488 51.9639C56.6719 51.8884 56.809 51.8384 56.9519 51.8168C57.0947 51.7952 57.2404 51.8025 57.3804 51.8383C57.5204 51.874 57.6518 51.9375 57.7668 52.0249C57.8818 52.1124 57.9781 52.222 58.05 52.3473Z" fill="#4F4F4F"/>
<Path d="M64.6056 51.2031L66.5604 52.0779C66.5077 52.2062 66.4295 52.3225 66.3305 52.4198C66.2316 52.517 66.1139 52.5932 65.9847 52.6436C65.8555 52.6941 65.7174 52.7179 65.5787 52.7134C65.44 52.709 65.3037 52.6765 65.178 52.6179C64.9228 52.4966 64.7224 52.2839 64.6164 52.0219C64.5104 51.76 64.5065 51.4678 64.6056 51.2031Z" fill="#4F4F4F"/>
<Path d="M65.6369 54.9125C65.6306 55.0827 65.5744 55.2473 65.4753 55.3859C65.3762 55.5244 65.2387 55.6308 65.0797 55.6918C64.9206 55.7528 64.7472 55.7658 64.5809 55.7291C64.4146 55.6924 64.2627 55.6077 64.1441 55.4855C64.0255 55.3632 63.9455 55.2088 63.9138 55.0415C63.8822 54.8741 63.9005 54.7012 63.9663 54.5441C64.0321 54.387 64.1427 54.2527 64.2841 54.1579C64.4256 54.0631 64.5918 54.0119 64.7621 54.0107C64.9975 54.015 65.2216 54.1122 65.3855 54.2812C65.5494 54.4502 65.6398 54.6772 65.6369 54.9125Z" fill="#4F4F4F"/>
<Path d="M61.2198 53.3896L61.5438 59.3944L64.3896 58.6384L61.2198 53.3896Z" fill="#F28F8F"/>
<Path d="M10.8 78.1224C11.7342 78.6246 15.5412 81.303 17.6094 81.5352C18.4842 81.6324 18.7218 81.492 18.6894 81.2652C18.6462 80.952 18.09 80.4822 17.955 80.2284C17.7228 79.7856 16.335 77.9496 16.875 76.9884C17.415 76.0272 17.8848 76.9452 19.17 78.2034C20.4552 79.4616 21.7728 79.899 22.9014 81.3624C24.03 82.8258 24.408 85.1424 26.2764 86.8218L33.7176 91.9032C33.7176 91.9032 37.1844 75.8166 38.7072 73.9212C40.3272 71.9286 47.277 76.2702 45.819 82.6044C44.361 88.9386 41.04 99.933 38.7288 102.088C37.2384 103.486 34.101 102.169 30.186 98.6856C27.0918 95.9316 22.8528 91.8006 21.06 90.3372C19.2672 88.8738 15.5412 88.0854 13.8294 87.0972C11.988 86.0172 11.583 85.3854 10.8756 83.9544C10.2114 82.6098 10.5084 80.4552 10.1142 79.6344C9.71997 78.8136 9.84957 77.6202 10.8 78.1224Z" fill="#FFA8A7"/>
<Path d="M44.4528 69.709C46.8396 71.1994 46.9584 73.3702 47.0772 75.8542C47.111 78.7619 46.6508 81.6542 45.7164 84.4078C44.7066 87.5344 43.1028 93.2422 43.1028 93.2422C43.1028 93.2422 36.8712 93.388 33.6636 90.6178C33.6636 90.6178 35.127 84.4618 36.1584 79.8178C37.1898 75.1738 38.4426 70.2328 44.4528 69.709Z" fill="#D1D1D1"/>
<Path d="M33.6906 91.9131C35.3916 92.8581 36.3906 94.8885 36.6984 95.6931C36.6247 94.7562 36.3298 93.8502 35.8379 93.0495C35.346 92.2487 34.6711 91.5761 33.8688 91.0869L33.6906 91.9131Z" fill="#F28F8F"/>
<Path d="M98.3394 208.624L140.017 232.686V241.553L98.3394 217.491V208.624Z" fill={brandColor}/>
<Path opacity="0.35" d="M98.3394 208.624L140.017 232.686V241.553L98.3394 217.491V208.624Z" fill="black"/>
<Path d="M181.694 208.624L140.017 232.686V241.553L181.694 217.491V208.624Z" fill={brandColor}/>
<Path opacity="0.2" d="M181.694 208.624L140.017 232.686V241.553L181.694 217.491V208.624Z" fill="black"/>
<Path d="M181.694 208.624L140.017 184.567L98.3394 208.624L140.017 232.687L181.694 208.624Z" fill={brandColor}/>
<Path opacity="0.15" d="M181.694 208.624L140.017 184.567L98.3394 208.624L140.017 232.687L181.694 208.624Z" fill="black"/>
<Path opacity="0.1" d="M140.017 232.686V230.154L102.724 208.624H98.3394L140.017 232.686Z" fill="black"/>
<Path opacity="0.1" d="M140.017 184.567V187.1L177.309 208.624H181.694L140.017 184.567Z" fill="black"/>
<Path d="M181.694 208.624H177.309L140.017 230.154V232.686L181.694 208.624Z" fill={brandColor}/>
<Path d="M140.017 184.567V187.1L102.724 208.624H98.3394L140.017 184.567Z" fill={brandColor}/>
<Path d="M140.168 198.181L158.074 208.517C159.413 209.294 159.413 210.547 158.074 211.319L144.72 219.052C143.968 219.437 143.135 219.637 142.29 219.637C141.445 219.637 140.612 219.437 139.86 219.052L121.954 208.717C120.614 207.939 120.614 206.686 121.954 205.914L135.313 198.181C136.065 197.798 136.897 197.598 137.74 197.598C138.584 197.598 139.416 197.798 140.168 198.181Z" fill="#4F4F4F"/>
<Path d="M144.72 219.051L157.631 211.594L140.168 201.512C139.414 201.132 138.582 200.935 137.738 200.935C136.894 200.935 136.061 201.132 135.308 201.512L122.396 208.98L139.86 219.051C140.612 219.436 141.445 219.636 142.29 219.636C143.135 219.636 143.968 219.436 144.72 219.051Z" fill="#4F4F4F"/>
<Path d="M129.352 208.641L137.187 204.121C137.333 204.048 137.494 204.01 137.657 204.01C137.82 204.01 137.981 204.048 138.127 204.121L139.088 204.661C139.347 204.807 139.347 205.05 139.088 205.201L131.252 209.721C131.108 209.794 130.948 209.832 130.785 209.832C130.623 209.832 130.463 209.794 130.318 209.721L129.357 209.181C129.301 209.162 129.252 209.126 129.217 209.078C129.183 209.03 129.164 208.972 129.163 208.913C129.162 208.853 129.18 208.795 129.214 208.747C129.248 208.698 129.296 208.661 129.352 208.641Z" fill="#4F4F4F"/>
<Path d="M141.053 215.406L148.889 210.887C149.034 210.813 149.194 210.775 149.356 210.775C149.518 210.775 149.678 210.813 149.823 210.887L150.79 211.427C151.049 211.572 151.049 211.815 150.79 211.967L142.954 216.486C142.809 216.559 142.649 216.598 142.487 216.598C142.325 216.598 142.165 216.559 142.02 216.486L141.059 215.946C141.003 215.927 140.954 215.891 140.919 215.843C140.884 215.795 140.865 215.738 140.865 215.678C140.864 215.619 140.882 215.561 140.916 215.512C140.95 215.464 140.998 215.427 141.053 215.406Z" fill="#4F4F4F"/>
<Path d="M121.91 226.136C121.866 225.317 121.629 224.519 121.218 223.809C120.807 223.098 120.234 222.495 119.545 222.048C119.307 221.874 119.027 221.768 118.733 221.739C118.44 221.711 118.144 221.761 117.877 221.886L116.856 222.48C116.616 222.65 116.425 222.88 116.304 223.148C116.182 223.416 116.134 223.711 116.165 224.003C116.21 224.823 116.446 225.62 116.856 226.331C117.266 227.042 117.838 227.647 118.525 228.096C118.764 228.27 119.045 228.377 119.34 228.405C119.634 228.434 119.93 228.383 120.199 228.258L121.214 227.648C121.452 227.48 121.643 227.251 121.765 226.986C121.887 226.72 121.937 226.427 121.91 226.136Z" fill={brandColor}/>
<Path opacity="0.1" d="M118.525 222.659C119.213 223.106 119.786 223.709 120.197 224.419C120.608 225.13 120.846 225.927 120.89 226.747C120.89 228.253 119.81 228.864 118.525 228.113C117.838 227.664 117.266 227.059 116.856 226.348C116.446 225.637 116.209 224.839 116.165 224.02C116.165 222.519 117.223 221.908 118.525 222.659Z" fill="black"/>
<Path d="M91.1304 239.906C88.4953 239.952 85.8925 239.322 83.5704 238.076L55.9224 222.113C53.703 220.828 52.4772 219.057 52.4772 217.124C52.4772 215.191 53.703 213.425 55.9224 212.14L87.9552 193.645C91.4652 191.62 94.4352 186.484 94.4352 182.429V81.0546C94.4352 80.7682 94.549 80.4935 94.7515 80.2909C94.954 80.0884 95.2287 79.9746 95.5152 79.9746C95.8016 79.9746 96.0763 80.0884 96.2789 80.2909C96.4814 80.4935 96.5952 80.7682 96.5952 81.0546V182.429C96.5952 187.321 93.2796 193.072 89.0352 195.518L57.0024 214.013C55.4796 214.894 54.6372 215.995 54.6372 217.124C54.6372 218.252 55.4796 219.359 57.0024 220.24L84.6504 236.202C88.2198 238.265 94.0302 238.265 97.6104 236.202L117.995 224.441C118.118 224.363 118.256 224.31 118.399 224.287C118.543 224.263 118.69 224.269 118.832 224.303C118.973 224.338 119.106 224.401 119.223 224.488C119.339 224.576 119.437 224.686 119.51 224.812C119.583 224.938 119.629 225.077 119.647 225.222C119.664 225.367 119.653 225.513 119.612 225.653C119.571 225.793 119.503 225.923 119.411 226.036C119.319 226.149 119.204 226.242 119.075 226.309L98.6904 238.076C96.3687 239.323 93.7655 239.954 91.1304 239.906Z" fill="#4F4F4F"/>
<Path d="M42.6168 42.2879C42.6008 42.2147 42.6002 42.1389 42.6151 42.0655C42.63 41.992 42.66 41.9225 42.7032 41.8613C42.7439 41.7972 42.7976 41.7425 42.8609 41.7006C42.9241 41.6588 42.9955 41.6307 43.0704 41.6183L45.6948 41.1107C45.7688 41.0939 45.8455 41.0929 45.92 41.1078C45.9944 41.1227 46.0649 41.1531 46.1268 41.1971C46.2522 41.2834 46.3393 41.415 46.3698 41.5643L46.7748 43.6703C46.79 43.7439 46.7897 43.8198 46.7739 43.8933C46.7581 43.9667 46.7271 44.0361 46.683 44.0969C46.6434 44.1613 46.5908 44.2167 46.5284 44.2595C46.4661 44.3023 46.3955 44.3315 46.3212 44.3453L43.6914 44.8475C43.6182 44.8635 43.5424 44.864 43.469 44.8492C43.3955 44.8343 43.326 44.8043 43.2648 44.7611C43.2007 44.7204 43.146 44.6666 43.1041 44.6034C43.0623 44.5401 43.0342 44.4687 43.0218 44.3939L42.6168 42.2879ZM40.4244 30.9155C40.4095 30.8413 40.4094 30.765 40.4242 30.6908C40.439 30.6167 40.4683 30.5462 40.5105 30.4834C40.5526 30.4207 40.6068 30.3669 40.6699 30.3252C40.733 30.2835 40.8037 30.2547 40.878 30.2405L43.5078 29.7329C43.5814 29.7177 43.6573 29.718 43.7308 29.7338C43.8042 29.7496 43.8736 29.7805 43.9344 29.8247C43.9978 29.8648 44.0522 29.9177 44.094 29.98C44.1358 30.0423 44.1642 30.1126 44.1774 30.1865L45.9 39.1883C45.9152 39.2619 45.9149 39.3378 45.8991 39.4113C45.8833 39.4847 45.8523 39.5541 45.8082 39.6149C45.7681 39.6783 45.7152 39.7327 45.6529 39.7745C45.5906 39.8163 45.5203 39.8447 45.4464 39.8579L42.8166 40.3655C42.743 40.3807 42.667 40.3804 42.5936 40.3646C42.5201 40.3488 42.4508 40.3178 42.39 40.2737C42.3266 40.2336 42.2722 40.1807 42.2304 40.1184C42.1885 40.0561 42.1601 39.9858 42.147 39.9119L40.4244 30.9155Z" fill={brandColor}/>
<Path d="M38.232 51.1009C38.1815 51.0449 38.1425 50.9796 38.1173 50.9085C38.0922 50.8375 38.0813 50.7622 38.0853 50.6869C38.0893 50.6116 38.1082 50.5379 38.1407 50.47C38.1733 50.402 38.219 50.3411 38.2751 50.2909L40.2678 48.5035C40.3234 48.4523 40.3891 48.4133 40.4607 48.3891C40.5324 48.3649 40.6083 48.3561 40.6835 48.3631C40.7584 48.3647 40.8321 48.3818 40.9 48.4134C40.9678 48.445 41.0284 48.4904 41.0778 48.5467L42.5088 50.1667C42.5592 50.2226 42.5982 50.288 42.6234 50.359C42.6485 50.4301 42.6594 50.5054 42.6554 50.5807C42.6514 50.6559 42.6325 50.7296 42.6 50.7976C42.5674 50.8656 42.5217 50.9264 42.4656 50.9767L40.5 52.7425C40.4443 52.7937 40.3786 52.8326 40.307 52.8568C40.2353 52.881 40.1594 52.8899 40.0842 52.8829C40.0093 52.8813 39.9356 52.8641 39.8678 52.8325C39.7999 52.8009 39.7393 52.7555 39.69 52.6993L38.232 51.1009ZM30.5046 42.4609C30.4029 42.347 30.3505 42.1975 30.3588 42.0451C30.361 41.9698 30.379 41.8959 30.4116 41.828C30.4441 41.7601 30.4905 41.6998 30.5478 41.6509L32.5403 39.8635C32.5955 39.8113 32.6611 39.7714 32.7327 39.7462C32.8043 39.7211 32.8805 39.7114 32.9562 39.7177C33.0314 39.72 33.1053 39.738 33.1732 39.7705C33.2411 39.8031 33.3014 39.8494 33.3503 39.9067L39.4632 46.7431C39.5144 46.7987 39.5533 46.8644 39.5775 46.9361C39.6017 47.0077 39.6106 47.0836 39.6035 47.1589C39.6019 47.2337 39.5848 47.3074 39.5532 47.3753C39.5216 47.4431 39.4762 47.5037 39.42 47.5531L37.422 49.3405C37.367 49.391 37.3021 49.4295 37.2315 49.4537C37.1608 49.4779 37.0859 49.4871 37.0116 49.4809C36.9358 49.48 36.8611 49.4632 36.7922 49.4316C36.7234 49.4 36.662 49.3542 36.612 49.2973L30.5046 42.4609Z" fill={brandColor}/>
<G opacity="0.6">
<Path d="M38.232 51.1009C38.1815 51.0449 38.1425 50.9796 38.1173 50.9085C38.0922 50.8375 38.0813 50.7622 38.0853 50.6869C38.0893 50.6116 38.1082 50.5379 38.1407 50.47C38.1733 50.402 38.219 50.3411 38.2751 50.2909L40.2678 48.5035C40.3234 48.4523 40.3891 48.4133 40.4607 48.3891C40.5324 48.3649 40.6083 48.3561 40.6835 48.3631C40.7584 48.3647 40.8321 48.3818 40.9 48.4134C40.9678 48.445 41.0284 48.4904 41.0778 48.5467L42.5088 50.1667C42.5592 50.2226 42.5982 50.288 42.6234 50.359C42.6485 50.4301 42.6594 50.5054 42.6554 50.5807C42.6514 50.6559 42.6325 50.7296 42.6 50.7976C42.5674 50.8656 42.5217 50.9264 42.4656 50.9767L40.5 52.7425C40.4443 52.7937 40.3786 52.8326 40.307 52.8568C40.2353 52.881 40.1594 52.8899 40.0842 52.8829C40.0093 52.8813 39.9356 52.8641 39.8678 52.8325C39.7999 52.8009 39.7393 52.7555 39.69 52.6993L38.232 51.1009ZM30.5046 42.4609C30.4029 42.347 30.3505 42.1975 30.3588 42.0451C30.361 41.9698 30.379 41.8959 30.4116 41.828C30.4441 41.7601 30.4905 41.6998 30.5478 41.6509L32.5403 39.8635C32.5955 39.8113 32.6611 39.7714 32.7327 39.7462C32.8043 39.7211 32.8805 39.7114 32.9562 39.7177C33.0314 39.72 33.1053 39.738 33.1732 39.7705C33.2411 39.8031 33.3014 39.8494 33.3503 39.9067L39.4632 46.7431C39.5144 46.7987 39.5533 46.8644 39.5775 46.9361C39.6017 47.0077 39.6106 47.0836 39.6035 47.1589C39.6019 47.2337 39.5848 47.3074 39.5532 47.3753C39.5216 47.4431 39.4762 47.5037 39.42 47.5531L37.422 49.3405C37.367 49.391 37.3021 49.4295 37.2315 49.4537C37.1608 49.4779 37.0859 49.4871 37.0116 49.4809C36.9358 49.48 36.8611 49.4632 36.7922 49.4316C36.7234 49.4 36.662 49.3542 36.612 49.2973L30.5046 42.4609Z" fill="#EDEDED"/>
</G>
<Path d="M89.64 25.9206C90.5649 25.8627 91.4796 26.1407 92.2158 26.7036C92.531 26.9906 92.7773 27.3451 92.9362 27.7407C93.0952 28.1362 93.1627 28.5625 93.1338 28.9878C93.1613 29.4154 93.0932 29.8437 92.9344 30.2416C92.7756 30.6395 92.5301 30.9971 92.2158 31.2882C91.4846 31.863 90.5686 32.151 89.64 32.0982H87.48V35.1492C87.4812 35.1984 87.4723 35.2473 87.4537 35.2928C87.4351 35.3384 87.4073 35.3796 87.372 35.4138C87.3382 35.4482 87.2978 35.4754 87.2533 35.494C87.2088 35.5125 87.161 35.522 87.1128 35.5218H86.0058C85.9567 35.5225 85.9079 35.5134 85.8624 35.4949C85.8168 35.4765 85.7755 35.4491 85.7407 35.4143C85.706 35.3796 85.6786 35.3382 85.6601 35.2927C85.6416 35.2471 85.6325 35.1983 85.6332 35.1492V26.304C85.6332 26.2553 85.6429 26.2071 85.6617 26.1622C85.6805 26.1173 85.708 26.0766 85.7427 26.0424C85.7773 26.0083 85.8185 25.9813 85.8636 25.9632C85.9088 25.9451 85.9571 25.9361 86.0058 25.9368L89.64 25.9206ZM87.48 30.3864H89.6022C90.0393 30.409 90.4733 30.302 90.8496 30.0786C91.0145 29.9547 91.1441 29.7899 91.2255 29.6004C91.307 29.411 91.3375 29.2035 91.314 28.9986C91.3403 28.7935 91.3111 28.5851 91.2294 28.3951C91.1477 28.2052 91.0166 28.0406 90.8496 27.9186C90.4695 27.7061 90.0372 27.605 89.6022 27.627H87.48V30.3864Z" fill="#4F4F4F"/>
<Path d="M94.3704 30.1535C94.4188 29.9351 94.5046 29.7268 94.6242 29.5379C94.7658 29.3019 94.9487 29.0933 95.1642 28.9223C95.4325 28.7151 95.7337 28.5545 96.0552 28.4471C96.4505 28.317 96.865 28.255 97.281 28.2635C97.7075 28.2567 98.1324 28.3187 98.5392 28.4471C98.8945 28.5602 99.2232 28.7439 99.5058 28.9871C99.7798 29.2334 99.9925 29.5404 100.127 29.8835C100.28 30.2794 100.355 30.7011 100.348 31.1255V35.1485C100.348 35.198 100.338 35.247 100.319 35.2925C100.299 35.338 100.271 35.3791 100.235 35.4131C100.201 35.4477 100.161 35.4751 100.116 35.4937C100.072 35.5122 100.024 35.5216 99.9756 35.5211H98.9388C98.8897 35.5218 98.8409 35.5127 98.7954 35.4942C98.7498 35.4757 98.7085 35.4483 98.6737 35.4136C98.639 35.3788 98.6116 35.3374 98.5931 35.2919C98.5746 35.2464 98.5655 35.1976 98.5662 35.1485V34.7003C98.3495 34.9888 98.066 35.2204 97.74 35.3753C97.3102 35.5781 96.8379 35.6744 96.363 35.6561C95.9968 35.6638 95.6319 35.6109 95.283 35.4995C94.9938 35.4084 94.727 35.2576 94.5 35.0567C94.2923 34.8662 94.1268 34.6345 94.014 34.3763C93.8996 34.1066 93.8426 33.816 93.8466 33.5231C93.833 33.241 93.8866 32.9598 94.0031 32.7025C94.1195 32.4453 94.2954 32.2194 94.5162 32.0435C95.0575 31.6477 95.6917 31.3985 96.3576 31.3199L98.5878 30.9365C98.6016 30.7836 98.575 30.6297 98.5105 30.4904C98.4461 30.351 98.3461 30.2311 98.2206 30.1427C97.942 29.9818 97.6242 29.9014 97.3026 29.9105C97.1175 29.9011 96.9328 29.9343 96.7626 30.0077C96.628 30.0754 96.5043 30.1627 96.3954 30.2669C96.3283 30.3289 96.2517 30.38 96.1686 30.4181C96.0963 30.4464 96.0194 30.461 95.9418 30.4613H94.6674C94.5816 30.4644 94.4981 30.4333 94.4352 30.3749C94.404 30.3483 94.3813 30.3131 94.3698 30.2738C94.3583 30.2345 94.3585 30.1927 94.3704 30.1535ZM96.66 34.0199C96.9408 34.0242 97.2202 33.9804 97.4862 33.8903C97.71 33.813 97.9171 33.6939 98.0964 33.5393C98.2525 33.4036 98.3777 33.236 98.4636 33.0479C98.5431 32.8788 98.5855 32.6947 98.5878 32.5079V32.3459L96.7248 32.6699C96.4394 32.704 96.1649 32.7998 95.9202 32.9507C95.8403 33.0071 95.7758 33.0826 95.7324 33.1703C95.6891 33.258 95.6682 33.3551 95.6718 33.4529C95.6708 33.546 95.6989 33.6372 95.7522 33.7136C95.8054 33.7901 95.8811 33.848 95.9688 33.8795C96.1868 33.9742 96.4223 34.022 96.66 34.0199Z" fill="#4F4F4F"/>
<Path d="M105.3 36.8878C105.499 36.8871 105.698 36.858 105.889 36.8014C106.085 36.7436 106.268 36.6482 106.429 36.5206C106.594 36.3868 106.732 36.2217 106.834 36.0346C106.941 35.8203 106.995 35.5831 106.99 35.3434V34.8358C106.902 34.9318 106.807 35.0203 106.704 35.1004C106.571 35.2069 106.426 35.2975 106.272 35.3704C106.084 35.4592 105.886 35.5279 105.683 35.5756C105.434 35.6322 105.178 35.6593 104.922 35.6566C104.495 35.6636 104.072 35.5731 103.685 35.392C103.325 35.2221 103.003 34.9794 102.74 34.6792C102.475 34.3772 102.266 34.0296 102.125 33.6532C101.973 33.2653 101.887 32.8546 101.871 32.4382C101.871 32.3032 101.871 32.1412 101.871 31.963C101.871 31.7848 101.871 31.6174 101.871 31.4824C101.887 31.0661 101.973 30.6554 102.125 30.2674C102.268 29.8917 102.476 29.5443 102.74 29.2414C103.001 28.9419 103.321 28.6992 103.68 28.5286C104.067 28.3476 104.49 28.2571 104.917 28.264C105.173 28.2614 105.428 28.2885 105.678 28.345C105.881 28.3928 106.078 28.4615 106.267 28.5502C106.421 28.6232 106.566 28.7138 106.699 28.8202C106.801 28.9004 106.897 28.9889 106.985 29.0848V28.7716C106.986 28.6742 107.025 28.581 107.094 28.5116C107.162 28.4421 107.255 28.4018 107.352 28.399H108.394C108.492 28.403 108.584 28.4436 108.653 28.5126C108.722 28.5816 108.763 28.6741 108.767 28.7716V35.1922C108.798 35.651 108.732 36.1113 108.572 36.5424C108.411 36.9734 108.161 37.3655 107.838 37.6924C107.13 38.2851 106.222 38.5863 105.3 38.5348C104.861 38.5381 104.424 38.4743 104.004 38.3458C103.636 38.2394 103.287 38.0734 102.973 37.8544C102.696 37.669 102.458 37.4326 102.271 37.1578C102.105 36.9201 102.006 36.6422 101.984 36.3532C101.98 36.305 101.987 36.2564 102.005 36.2114C102.023 36.1663 102.051 36.1261 102.087 36.094C102.158 36.0253 102.253 35.9866 102.352 35.986H103.286C103.347 35.9848 103.407 35.9956 103.464 36.0178C103.52 36.0401 103.572 36.0733 103.615 36.1156C103.707 36.202 103.783 36.283 103.847 36.3532C103.976 36.5186 104.143 36.6502 104.333 36.7366C104.641 36.8566 104.971 36.9082 105.3 36.8878ZM103.68 31.5796C103.653 31.8345 103.653 32.0916 103.68 32.3464C103.684 32.8277 103.878 33.2878 104.22 33.6262C104.538 33.8892 104.941 34.0274 105.354 34.015C105.767 34.0271 106.169 33.8846 106.483 33.6154C106.644 33.4719 106.774 33.2976 106.867 33.1029C106.96 32.9082 107.013 32.6969 107.023 32.4814C107.042 32.3022 107.052 32.1218 107.05 31.9414C107.051 31.7611 107.042 31.5808 107.023 31.4014C107 30.9803 106.815 30.5845 106.505 30.2982C106.195 30.0118 105.786 29.8574 105.365 29.8678C104.952 29.8555 104.549 29.9937 104.231 30.2566C104.054 30.4284 103.914 30.6342 103.82 30.8616C103.725 31.0891 103.678 31.3333 103.68 31.5796Z" fill="#4F4F4F"/>
<Path d="M110.306 31.9628C110.303 31.4705 110.384 30.9813 110.543 30.5156C110.694 30.0802 110.931 29.6797 111.24 29.3384C111.539 29.0012 111.908 28.7323 112.32 28.55C112.76 28.363 113.233 28.2666 113.711 28.2666C114.188 28.2666 114.661 28.363 115.101 28.55C115.508 28.7245 115.876 28.9799 116.181 29.3006C116.477 29.6244 116.708 30.0021 116.861 30.413C117.02 30.8398 117.1 31.2916 117.099 31.7468V32.3624C117.101 32.4108 117.092 32.4591 117.074 32.5038C117.055 32.5486 117.027 32.5888 116.991 32.6216C116.958 32.6577 116.918 32.6865 116.874 32.706C116.829 32.7256 116.781 32.7354 116.732 32.735H112.158C112.156 32.9229 112.201 33.1084 112.288 33.275C112.373 33.4345 112.493 33.5729 112.639 33.68C112.791 33.7935 112.963 33.8777 113.146 33.9284C113.338 33.9828 113.536 34.0101 113.735 34.0094C113.974 34.0158 114.213 33.9849 114.442 33.9176C114.604 33.8679 114.757 33.7932 114.896 33.6962C114.973 33.6364 115.056 33.5857 115.144 33.545C115.227 33.5139 115.315 33.4992 115.403 33.5018H116.483C116.582 33.5023 116.677 33.541 116.748 33.6098C116.786 33.6418 116.815 33.6828 116.833 33.729C116.851 33.7752 116.857 33.8252 116.851 33.8744C116.819 34.0521 116.747 34.2202 116.64 34.3658C116.477 34.5945 116.276 34.7936 116.046 34.9544C115.743 35.1639 115.412 35.3294 115.063 35.4458C114.63 35.5892 114.175 35.6586 113.719 35.651C113.241 35.6586 112.767 35.5686 112.325 35.3864C111.912 35.2179 111.543 34.9575 111.245 34.625C110.936 34.2948 110.698 33.9053 110.543 33.4802C110.378 32.9916 110.298 32.4784 110.306 31.9628ZM113.665 29.9054C113.432 29.8986 113.201 29.939 112.984 30.0242C112.809 30.092 112.649 30.1949 112.514 30.3266C112.389 30.4423 112.288 30.5818 112.217 30.737C112.151 30.873 112.107 31.0189 112.088 31.169H115.182C115.162 31.022 115.128 30.8773 115.079 30.737C115.028 30.5833 114.944 30.443 114.831 30.3266C114.706 30.194 114.553 30.0907 114.383 30.0242C114.154 29.9369 113.91 29.8965 113.665 29.9054Z" fill="#4F4F4F"/>
<Path d="M128.326 35.1485C128.326 35.1972 128.317 35.2455 128.299 35.2907C128.281 35.3359 128.254 35.377 128.22 35.4117C128.186 35.4463 128.145 35.4739 128.1 35.4927C128.055 35.5114 128.007 35.5211 127.958 35.5211H126.9C126.852 35.5216 126.804 35.5123 126.759 35.4937C126.715 35.4752 126.674 35.4477 126.641 35.4131C126.605 35.3791 126.576 35.3381 126.557 35.2926C126.537 35.2471 126.527 35.198 126.527 35.1485V31.6709C126.553 31.2027 126.417 30.7398 126.144 30.3587C126.001 30.189 125.82 30.0558 125.615 29.9704C125.41 29.8849 125.188 29.8496 124.967 29.8673C124.752 29.8569 124.538 29.8957 124.34 29.9809C124.143 30.0661 123.967 30.1953 123.827 30.3587C123.532 30.7305 123.383 31.1969 123.406 31.6709V35.1485C123.407 35.1977 123.399 35.2466 123.38 35.2921C123.361 35.3377 123.334 35.3789 123.298 35.4131C123.264 35.4475 123.224 35.4747 123.18 35.4933C123.135 35.5118 123.087 35.5213 123.039 35.5211H122.04C121.992 35.5213 121.944 35.5118 121.9 35.4933C121.855 35.4747 121.815 35.4475 121.781 35.4131C121.746 35.3789 121.718 35.3377 121.699 35.2921C121.681 35.2466 121.672 35.1977 121.673 35.1485V28.7711C121.671 28.7227 121.68 28.6744 121.698 28.6296C121.717 28.5849 121.745 28.5447 121.781 28.5119C121.814 28.4758 121.854 28.447 121.898 28.4275C121.943 28.4079 121.991 28.3981 122.04 28.3985H123.082C123.131 28.3981 123.179 28.4079 123.224 28.4275C123.269 28.447 123.309 28.4758 123.341 28.5119C123.377 28.5447 123.405 28.5849 123.424 28.6296C123.443 28.6744 123.451 28.7227 123.449 28.7711V29.0843C123.694 28.8433 123.977 28.6445 124.286 28.4957C124.642 28.3322 125.03 28.2527 125.42 28.2635C125.9 28.2477 126.377 28.3362 126.819 28.5227C127.171 28.6791 127.481 28.918 127.721 29.2193C127.955 29.5203 128.121 29.8685 128.207 30.2399C128.305 30.641 128.354 31.0527 128.353 31.4657L128.326 35.1485Z" fill="#4F4F4F"/>
<Path d="M133.283 28.2642C133.747 28.2566 134.208 28.3354 134.644 28.4964C135.033 28.6499 135.39 28.8752 135.697 29.1606C135.992 29.4334 136.234 29.7595 136.409 30.1218C136.589 30.4899 136.694 30.89 136.717 31.299C136.724 31.4033 136.724 31.5079 136.717 31.6122V32.3736C136.724 32.4761 136.724 32.5789 136.717 32.6814C136.683 33.0892 136.577 33.4878 136.404 33.8586C136.234 34.2193 135.993 34.5424 135.697 34.809C135.388 35.085 135.031 35.3011 134.644 35.4462C133.769 35.7507 132.818 35.7507 131.944 35.4462C131.546 35.3049 131.179 35.0886 130.864 34.809C130.569 34.5422 130.33 34.219 130.162 33.8586C129.987 33.4881 129.879 33.0895 129.843 32.6814C129.843 32.5986 129.843 32.496 129.843 32.3736C129.843 32.2494 129.843 32.1252 129.843 31.9956C129.843 31.866 129.843 31.7418 129.843 31.6122C129.843 31.4826 129.843 31.38 129.843 31.299C129.872 30.8909 129.976 30.4917 130.151 30.1218C130.326 29.7595 130.568 29.4334 130.864 29.1606C131.179 28.8794 131.546 28.6612 131.944 28.518C132.371 28.3522 132.825 28.2662 133.283 28.2642ZM134.941 31.3422C134.922 31.0971 134.854 30.8583 134.741 30.6402C134.645 30.4659 134.512 30.3148 134.352 30.1974C134.201 30.0861 134.028 30.0087 133.844 29.9706C133.667 29.929 133.486 29.9073 133.304 29.9058C133.123 29.907 132.941 29.9287 132.764 29.9706C132.581 30.0087 132.408 30.0861 132.257 30.1974C132.094 30.3118 131.96 30.4636 131.868 30.6402C131.752 30.8573 131.684 31.0966 131.668 31.3422C131.668 31.4178 131.668 31.5096 131.668 31.6176C131.668 31.7256 131.668 31.8444 131.668 31.9632C131.668 32.082 131.668 32.1954 131.668 32.3088C131.664 32.3987 131.664 32.4888 131.668 32.5788C131.684 32.8244 131.752 33.0639 131.868 33.2808C131.962 33.4578 132.095 33.6111 132.257 33.729C132.41 33.836 132.582 33.9129 132.764 33.9558C132.942 33.9933 133.123 34.0132 133.304 34.0152C133.486 34.013 133.667 33.9931 133.844 33.9558C134.026 33.9129 134.199 33.836 134.352 33.729C134.511 33.6081 134.644 33.4555 134.741 33.2808C134.855 33.0629 134.923 32.824 134.941 32.5788C134.941 32.514 134.941 32.4222 134.941 32.3088V31.6176C134.951 31.5096 134.946 31.4178 134.941 31.3206V31.3422Z" fill="#4F4F4F"/>
<Path d="M140.605 32.9406C140.593 33.1878 140.674 33.4306 140.832 33.621C140.948 33.7184 141.082 33.7911 141.227 33.8347C141.372 33.8784 141.524 33.892 141.674 33.8748H142.511C142.56 33.874 142.608 33.8832 142.652 33.9018C142.697 33.9203 142.737 33.9479 142.771 33.9828C142.805 34.0164 142.833 34.0568 142.851 34.1013C142.87 34.1459 142.879 34.1937 142.879 34.242V35.1438C142.879 35.1925 142.87 35.2408 142.852 35.286C142.834 35.3312 142.807 35.3723 142.773 35.407C142.739 35.4416 142.698 35.4692 142.653 35.488C142.608 35.5067 142.56 35.5164 142.511 35.5164H141.48C140.766 35.5636 140.06 35.3399 139.504 34.89C139.257 34.6414 139.068 34.3422 138.948 34.013C138.829 33.6838 138.782 33.3327 138.812 32.9838V30.0462H137.905C137.808 30.0434 137.715 30.0031 137.647 29.9337C137.578 29.8643 137.539 29.7711 137.538 29.6736V28.7718C137.539 28.6743 137.578 28.5812 137.647 28.5117C137.715 28.4423 137.808 28.402 137.905 28.3992H138.812V26.169C138.812 26.0716 138.851 25.9782 138.92 25.9094C138.989 25.8405 139.082 25.8018 139.18 25.8018H140.222C140.27 25.801 140.318 25.8102 140.363 25.8288C140.407 25.8473 140.448 25.8749 140.481 25.9098C140.516 25.9434 140.543 25.9838 140.562 26.0283C140.58 26.0729 140.59 26.1207 140.589 26.169V28.3992H142.355C142.452 28.4032 142.545 28.4437 142.614 28.5128C142.683 28.5818 142.723 28.6743 142.727 28.7718V29.7006C142.723 29.7982 142.683 29.8906 142.614 29.9597C142.545 30.0287 142.452 30.0692 142.355 30.0732H140.589L140.605 32.9406Z" fill="#4F4F4F"/>
<Path d="M149.58 28.3988H151.481C151.53 28.3986 151.579 28.4086 151.625 28.4281C151.67 28.4476 151.711 28.4762 151.745 28.5122C151.78 28.5459 151.807 28.5862 151.826 28.6308C151.845 28.6753 151.854 28.7232 151.853 28.7714V29.7002C151.854 29.7485 151.845 29.7964 151.826 29.8409C151.807 29.8855 151.78 29.9258 151.745 29.9594C151.711 29.9954 151.67 30.0241 151.625 30.0436C151.579 30.0631 151.53 30.073 151.481 30.0728H149.58V35.1758C149.581 35.2245 149.572 35.2728 149.554 35.318C149.535 35.3632 149.509 35.4043 149.474 35.439C149.44 35.4737 149.399 35.5012 149.355 35.52C149.31 35.5388 149.261 35.5484 149.213 35.5484H148.171C148.122 35.5489 148.074 35.5396 148.03 35.521C147.985 35.5025 147.945 35.475 147.911 35.4404C147.875 35.4064 147.847 35.3654 147.827 35.3199C147.808 35.2744 147.798 35.2254 147.798 35.1758V30.0458H146.88C146.831 30.0466 146.783 30.0369 146.738 30.0174C146.693 29.9978 146.653 29.9688 146.621 29.9324C146.585 29.8996 146.557 29.8595 146.538 29.8147C146.52 29.77 146.511 29.7217 146.513 29.6732V28.7714C146.511 28.723 146.52 28.6747 146.538 28.63C146.557 28.5852 146.585 28.545 146.621 28.5122C146.653 28.4758 146.693 28.4469 146.738 28.4273C146.783 28.4077 146.831 28.398 146.88 28.3988H147.782V27.7832C147.771 27.4031 147.837 27.0248 147.976 26.6708C148.089 26.3788 148.275 26.1204 148.516 25.9202C148.77 25.7243 149.063 25.5844 149.375 25.5098C149.74 25.426 150.113 25.3861 150.487 25.391H151.6C151.648 25.3902 151.696 25.3994 151.74 25.418C151.785 25.4366 151.825 25.4642 151.859 25.499C151.893 25.5327 151.921 25.573 151.939 25.6175C151.958 25.6621 151.967 25.71 151.967 25.7582V26.66C151.968 26.7087 151.959 26.757 151.94 26.8022C151.922 26.8474 151.895 26.8885 151.861 26.9232C151.827 26.9579 151.786 26.9854 151.741 27.0042C151.696 27.023 151.648 27.0326 151.6 27.0326H150.66C150.383 27.0134 150.107 27.0773 149.866 27.2162C149.765 27.3018 149.687 27.4113 149.638 27.5349C149.59 27.6585 149.574 27.7921 149.591 27.9236L149.58 28.3988Z" fill="#4F4F4F"/>
<Path d="M156.06 28.2642C156.524 28.2566 156.986 28.3354 157.421 28.4964C157.803 28.6522 158.152 28.8774 158.452 29.1606C158.748 29.4334 158.99 29.7595 159.165 30.1218C159.345 30.4899 159.449 30.89 159.473 31.299C159.48 31.4033 159.48 31.5079 159.473 31.6122V32.3736C159.479 32.4761 159.479 32.5789 159.473 32.6814C159.439 33.0892 159.333 33.4878 159.16 33.8586C158.989 34.2193 158.749 34.5424 158.452 34.809C158.144 35.085 157.787 35.3011 157.399 35.4462C156.968 35.5917 156.515 35.6576 156.06 35.6406C155.594 35.648 155.131 35.5693 154.694 35.4084C154.306 35.2633 153.949 35.0472 153.641 34.7712C153.346 34.5044 153.107 34.1812 152.939 33.8208C152.761 33.4512 152.653 33.0522 152.62 32.6436C152.62 32.5626 152.62 32.46 152.62 32.3358C152.62 32.2116 152.62 32.0874 152.62 31.9578C152.62 31.8282 152.62 31.704 152.62 31.5744C152.62 31.4448 152.62 31.3422 152.62 31.2612C152.644 30.8522 152.748 30.4521 152.928 30.084C153.101 29.7369 153.335 29.4241 153.619 29.1606C153.927 28.8829 154.284 28.665 154.672 28.518C155.115 28.347 155.586 28.2609 156.06 28.2642ZM157.68 31.3206C157.663 31.0759 157.597 30.8371 157.486 30.6186C157.39 30.4428 157.255 30.2914 157.091 30.1758C156.942 30.0646 156.771 29.9872 156.589 29.949C156.412 29.9074 156.231 29.8857 156.049 29.8842C155.867 29.8851 155.686 29.9069 155.509 29.949C155.326 29.9871 155.153 30.0645 155.002 30.1758C154.839 30.2902 154.705 30.442 154.613 30.6186C154.497 30.8357 154.429 31.075 154.413 31.3206C154.413 31.3962 154.413 31.488 154.413 31.596C154.413 31.704 154.413 31.8228 154.413 31.9416C154.413 32.0604 154.413 32.1738 154.413 32.2872C154.408 32.3771 154.408 32.4672 154.413 32.5572C154.428 32.8028 154.497 33.0423 154.613 33.2592C154.707 33.4362 154.84 33.5895 155.002 33.7074C155.155 33.8144 155.327 33.8913 155.509 33.9342C155.687 33.9721 155.868 33.992 156.049 33.9936C156.231 33.9914 156.412 33.9715 156.589 33.9342C156.77 33.8912 156.94 33.8142 157.091 33.7074C157.254 33.5883 157.388 33.4354 157.486 33.2592C157.598 33.0409 157.664 32.802 157.68 32.5572C157.687 32.4673 157.687 32.377 157.68 32.2872V31.6176C157.687 31.5187 157.687 31.4194 157.68 31.3206Z" fill="#4F4F4F"/>
<Path d="M160.979 28.771C160.981 28.6736 161.02 28.5804 161.088 28.511C161.157 28.4415 161.249 28.4012 161.347 28.3984H162.389C162.486 28.4024 162.579 28.443 162.648 28.512C162.717 28.581 162.757 28.6735 162.761 28.771V32.2486C162.738 32.7113 162.859 33.1698 163.107 33.5608C163.241 33.7326 163.416 33.868 163.616 33.9547C163.816 34.0415 164.035 34.0769 164.252 34.0576C164.463 34.0696 164.673 34.0307 164.866 33.9443C165.059 33.8578 165.228 33.7263 165.359 33.5608C165.632 33.1797 165.767 32.7169 165.742 32.2486V28.771C165.746 28.6735 165.787 28.581 165.856 28.512C165.925 28.443 166.017 28.4024 166.115 28.3984H167.152C167.201 28.3982 167.25 28.4082 167.296 28.4277C167.341 28.4472 167.382 28.4758 167.416 28.5118C167.451 28.5455 167.478 28.5858 167.497 28.6304C167.515 28.6749 167.525 28.7228 167.524 28.771V35.1484C167.525 35.1976 167.516 35.2463 167.497 35.2919C167.479 35.3374 167.451 35.3788 167.417 35.4135C167.382 35.4483 167.341 35.4757 167.295 35.4942C167.25 35.5126 167.201 35.5218 167.152 35.521H166.115C166.067 35.5215 166.019 35.5122 165.974 35.4936C165.93 35.4751 165.889 35.4477 165.856 35.413C165.82 35.379 165.791 35.338 165.771 35.2925C165.752 35.247 165.742 35.198 165.742 35.1484V34.8352C165.51 35.0511 165.248 35.2329 164.965 35.3752C164.618 35.5544 164.231 35.6418 163.841 35.629C163.367 35.6449 162.895 35.5564 162.459 35.3698C162.114 35.2145 161.813 34.975 161.584 34.6732C161.358 34.3697 161.198 34.022 161.114 33.6526C161.022 33.2506 160.977 32.8393 160.979 32.4268V28.771Z" fill="#4F4F4F"/>
<Path d="M176.094 35.1485C176.095 35.1972 176.086 35.2455 176.068 35.2907C176.049 35.3359 176.023 35.377 175.988 35.4117C175.954 35.4463 175.913 35.4739 175.869 35.4927C175.824 35.5114 175.775 35.5211 175.727 35.5211H174.685C174.636 35.5216 174.588 35.5123 174.544 35.4937C174.499 35.4752 174.459 35.4477 174.425 35.4131C174.389 35.3791 174.361 35.3381 174.341 35.2926C174.322 35.2471 174.312 35.198 174.312 35.1485V31.6709C174.337 31.2027 174.202 30.7398 173.929 30.3587C173.786 30.189 173.604 30.0558 173.4 29.9704C173.195 29.8849 172.973 29.8496 172.751 29.8673C172.537 29.8569 172.322 29.8957 172.125 29.9809C171.927 30.0661 171.752 30.1953 171.612 30.3587C171.317 30.7305 171.167 31.1969 171.191 31.6709V35.1485C171.192 35.1977 171.183 35.2466 171.164 35.2921C171.146 35.3377 171.118 35.3789 171.083 35.4131C171.049 35.4475 171.009 35.4747 170.964 35.4933C170.92 35.5118 170.872 35.5213 170.824 35.5211H169.781C169.733 35.5213 169.685 35.5118 169.641 35.4933C169.596 35.4747 169.556 35.4475 169.522 35.4131C169.487 35.3789 169.459 35.3377 169.44 35.2921C169.422 35.2466 169.413 35.1977 169.414 35.1485V28.7711C169.412 28.7227 169.421 28.6744 169.44 28.6296C169.458 28.5849 169.486 28.5447 169.522 28.5119C169.555 28.4758 169.595 28.447 169.64 28.4275C169.684 28.4079 169.733 28.3981 169.781 28.3985H170.824C170.872 28.3981 170.921 28.4079 170.965 28.4275C171.01 28.447 171.05 28.4758 171.083 28.5119C171.118 28.5447 171.147 28.5849 171.165 28.6296C171.184 28.6744 171.193 28.7227 171.191 28.7711V29.0843C171.435 28.8433 171.718 28.6445 172.028 28.4957C172.383 28.3322 172.771 28.2527 173.162 28.2635C173.641 28.2477 174.118 28.3362 174.56 28.5227C174.913 28.6791 175.222 28.918 175.462 29.2193C175.696 29.5203 175.862 29.8685 175.948 30.2399C176.047 30.641 176.096 31.0527 176.094 31.4657V35.1485Z" fill="#4F4F4F"/>
<Path d="M180.652 28.2634C180.908 28.2602 181.163 28.2874 181.413 28.3444C181.616 28.3921 181.813 28.4609 182.002 28.5496C182.156 28.6225 182.301 28.7131 182.434 28.8196C182.537 28.8984 182.633 28.987 182.72 29.0842V26.1682C182.72 26.1195 182.73 26.0713 182.748 26.0264C182.767 25.9815 182.795 25.9408 182.829 25.9066C182.864 25.8725 182.905 25.8455 182.95 25.8274C182.995 25.8093 183.044 25.8003 183.092 25.801H184.14C184.188 25.7992 184.237 25.8079 184.282 25.8265C184.326 25.8452 184.366 25.8733 184.399 25.909C184.436 25.9416 184.465 25.9816 184.484 26.0263C184.504 26.071 184.513 26.1194 184.513 26.1682V35.1484C184.513 35.1979 184.503 35.247 184.483 35.2925C184.464 35.338 184.435 35.379 184.399 35.413C184.366 35.4476 184.325 35.4751 184.281 35.4936C184.236 35.5122 184.188 35.5215 184.14 35.521H183.103C183.054 35.5217 183.005 35.5126 182.96 35.4941C182.914 35.4757 182.873 35.4483 182.838 35.4135C182.803 35.3788 182.776 35.3374 182.758 35.2919C182.739 35.2463 182.73 35.1976 182.731 35.1484V34.8352C182.644 34.9325 182.548 35.0211 182.444 35.0998C182.311 35.2063 182.166 35.2969 182.012 35.3698C181.824 35.4585 181.627 35.5273 181.424 35.575C181.174 35.632 180.919 35.6592 180.662 35.656C180.235 35.663 179.813 35.5725 179.426 35.3914C179.065 35.2215 178.743 34.9788 178.481 34.6786C178.217 34.3752 178.009 34.028 177.865 33.6526C177.713 33.2647 177.628 32.854 177.611 32.4376C177.611 32.3026 177.611 32.1406 177.611 31.9624C177.611 31.7842 177.611 31.6168 177.611 31.4818C177.628 31.0655 177.713 30.6548 177.865 30.2668C178.01 29.8921 178.218 29.545 178.481 29.2408C178.743 28.9407 179.065 28.698 179.426 28.528C179.809 28.3485 180.228 28.2581 180.652 28.2634ZM179.377 31.579C179.35 31.8339 179.35 32.0909 179.377 32.3458C179.383 32.8266 179.577 33.2859 179.917 33.6256C180.236 33.8877 180.639 34.0257 181.051 34.0144C181.466 34.0257 181.87 33.8834 182.185 33.6148C182.346 33.4713 182.477 33.297 182.57 33.1023C182.662 32.9076 182.715 32.6963 182.725 32.4808C182.745 32.3015 182.754 32.1212 182.752 31.9408C182.754 31.7604 182.745 31.5801 182.725 31.4008C182.703 30.9797 182.517 30.5839 182.208 30.2975C181.898 30.0112 181.489 29.8568 181.067 29.8672C180.655 29.8559 180.252 29.994 179.933 30.256C179.757 30.4281 179.617 30.6338 179.521 30.8611C179.426 31.0884 179.377 31.3325 179.377 31.579Z" fill="#4F4F4F"/>
<Path d="M106.078 49.0109C106.122 49.0104 106.166 49.0193 106.207 49.037C106.248 49.0547 106.285 49.0807 106.315 49.1135C106.347 49.1444 106.372 49.1814 106.388 49.2223C106.405 49.2631 106.413 49.307 106.412 49.3511V50.6795C106.413 50.7236 106.405 50.7675 106.388 50.8083C106.372 50.8492 106.347 50.8862 106.315 50.9171C106.285 50.9499 106.248 50.9759 106.207 50.9936C106.166 51.0113 106.122 51.0202 106.078 51.0197H100.138C100.093 51.0205 100.049 51.0118 100.008 50.9941C99.9668 50.9764 99.93 50.9502 99.9 50.9171C99.8678 50.8865 99.842 50.8496 99.8244 50.8088C99.8068 50.768 99.7976 50.724 99.7974 50.6795V42.5795C99.7976 42.535 99.8068 42.491 99.8244 42.4502C99.842 42.4094 99.8678 42.3725 99.9 42.3419C99.93 42.3089 99.9668 42.2826 100.008 42.2649C100.049 42.2472 100.093 42.2385 100.138 42.2393H105.986C106.075 42.242 106.16 42.2787 106.223 42.342C106.287 42.4052 106.323 42.4901 106.326 42.5795V43.9025C106.327 43.9479 106.318 43.9929 106.3 44.0347C106.282 44.0765 106.256 44.1143 106.223 44.1455C106.193 44.177 106.156 44.2019 106.115 44.2186C106.074 44.2354 106.03 44.2435 105.986 44.2427H102.119V45.5981H105.71C105.755 45.5973 105.799 45.606 105.84 45.6237C105.881 45.6414 105.918 45.6677 105.948 45.7007C105.98 45.7313 106.006 45.7682 106.024 45.809C106.041 45.8498 106.05 45.8938 106.051 45.9383V47.2667C106.05 47.3112 106.041 47.3552 106.024 47.396C106.006 47.4368 105.98 47.4737 105.948 47.5043C105.918 47.5374 105.881 47.5636 105.84 47.5813C105.799 47.599 105.755 47.6077 105.71 47.6069H102.119V49.0109H106.078Z" fill={brandColor}/>
<Path d="M111.596 42.2339C112.095 42.2272 112.593 42.2872 113.076 42.4121C113.478 42.519 113.856 42.7024 114.188 42.9521C114.494 43.1895 114.735 43.4995 114.89 43.8539C115.06 44.2551 115.143 44.6875 115.133 45.1229C115.155 45.6712 115.02 46.2142 114.745 46.6889C114.485 47.1031 114.11 47.4317 113.665 47.6339L115.22 50.6201C115.244 50.6631 115.257 50.7113 115.258 50.7605C115.258 50.8335 115.229 50.9036 115.177 50.9552C115.125 51.0069 115.055 51.0359 114.982 51.0359H113.276C113.212 51.0424 113.147 51.0357 113.086 51.0162C113.025 50.9967 112.968 50.9648 112.919 50.9225C112.852 50.8549 112.794 50.7786 112.747 50.6957L111.353 47.9957H110.16V50.6957C110.161 50.7398 110.153 50.7837 110.136 50.8245C110.119 50.8654 110.094 50.9024 110.063 50.9333C110.033 50.9661 109.996 50.9921 109.955 51.0098C109.914 51.0275 109.87 51.0364 109.825 51.0359H108.205C108.161 51.0364 108.116 51.0275 108.076 51.0098C108.035 50.9921 107.998 50.9661 107.968 50.9333C107.936 50.9024 107.911 50.8654 107.894 50.8245C107.878 50.7837 107.87 50.7398 107.87 50.6957V42.5957C107.87 42.5516 107.878 42.5077 107.894 42.4669C107.911 42.426 107.936 42.389 107.968 42.3581C107.998 42.3253 108.035 42.2993 108.076 42.2816C108.116 42.2639 108.161 42.255 108.205 42.2555L111.596 42.2339ZM110.176 46.0139H111.596C111.901 46.026 112.202 45.9571 112.471 45.8141C112.589 45.7356 112.684 45.626 112.744 45.4974C112.804 45.3688 112.827 45.2261 112.811 45.0851C112.827 44.9448 112.804 44.8028 112.744 44.675C112.684 44.5473 112.589 44.4387 112.471 44.3615C112.202 44.2185 111.901 44.1496 111.596 44.1617H110.16L110.176 46.0139Z" fill={brandColor}/>
<Path d="M120.317 42.2339C120.816 42.2272 121.314 42.2872 121.797 42.4121C122.199 42.519 122.577 42.7024 122.909 42.9521C123.216 43.188 123.458 43.4984 123.611 43.8539C123.781 44.2551 123.864 44.6875 123.854 45.1229C123.876 45.6712 123.741 46.2142 123.466 46.6889C123.206 47.1031 122.831 47.4317 122.386 47.6339L123.941 50.6201C123.965 50.6631 123.978 50.7113 123.979 50.7605C123.979 50.8335 123.95 50.9036 123.898 50.9552C123.846 51.0069 123.776 51.0359 123.703 51.0359H121.997C121.933 51.0424 121.868 51.0357 121.807 51.0162C121.746 50.9967 121.689 50.9648 121.64 50.9225C121.573 50.8549 121.515 50.7786 121.468 50.6957L120.074 47.9957H118.924V50.6957C118.924 50.7402 118.915 50.7842 118.897 50.825C118.88 50.8658 118.854 50.9027 118.822 50.9333C118.791 50.9661 118.755 50.9921 118.714 51.0098C118.673 51.0275 118.629 51.0364 118.584 51.0359H116.937C116.892 51.0364 116.848 51.0275 116.807 51.0098C116.766 50.9921 116.73 50.9661 116.699 50.9333C116.668 50.9024 116.643 50.8654 116.626 50.8245C116.61 50.7837 116.601 50.7398 116.602 50.6957V42.5957C116.601 42.5516 116.61 42.5077 116.626 42.4669C116.643 42.426 116.668 42.389 116.699 42.3581C116.73 42.3253 116.766 42.2993 116.807 42.2816C116.848 42.2639 116.892 42.255 116.937 42.2555L120.317 42.2339ZM118.903 46.0139H120.317C120.622 46.026 120.923 45.9571 121.192 45.8141C121.31 45.7356 121.405 45.626 121.465 45.4974C121.525 45.3688 121.548 45.2261 121.532 45.0851C121.548 44.9448 121.525 44.8028 121.465 44.675C121.405 44.5473 121.31 44.4387 121.192 44.3615C120.923 44.2185 120.622 44.1496 120.317 44.1617H118.903V46.0139Z" fill={brandColor}/>
<Path d="M125.01 45.5114C125.034 45.0557 125.138 44.6077 125.318 44.1884C125.494 43.7778 125.755 43.4096 126.085 43.1084C126.434 42.788 126.843 42.5402 127.289 42.3794C128.348 42.0194 129.497 42.0194 130.556 42.3794C131.001 42.5415 131.41 42.7891 131.76 43.1084C132.088 43.4098 132.348 43.7781 132.521 44.1884C132.707 44.606 132.811 45.0549 132.829 45.5114C132.829 45.8678 132.856 46.2458 132.856 46.64C132.856 47.0342 132.856 47.4014 132.829 47.72C132.81 48.1781 132.706 48.6287 132.521 49.0484C132.343 49.4561 132.084 49.8235 131.76 50.1284C131.408 50.449 130.995 50.6952 130.545 50.852C129.485 51.2049 128.338 51.2049 127.278 50.852C126.832 50.6951 126.422 50.4489 126.074 50.1284C125.748 49.8237 125.487 49.4564 125.307 49.0484C125.128 48.627 125.023 48.1774 124.999 47.72C124.999 47.3798 124.999 47.0126 124.999 46.64C124.999 46.2674 124.994 45.8678 125.01 45.5114ZM130.518 47.6714C130.518 47.5202 130.518 47.3528 130.545 47.1692C130.572 46.9856 130.545 46.7966 130.545 46.6022C130.545 46.4078 130.545 46.2242 130.545 46.0622C130.545 45.9002 130.545 45.722 130.518 45.5762C130.504 45.3799 130.461 45.1869 130.388 45.0038C130.321 44.8315 130.218 44.6751 130.086 44.5448C129.948 44.4106 129.785 44.3059 129.605 44.237C129.388 44.1574 129.157 44.119 128.925 44.1236C128.695 44.1184 128.466 44.1568 128.25 44.237C128.068 44.3045 127.903 44.4094 127.764 44.5448C127.634 44.6766 127.531 44.8325 127.462 45.0038C127.389 45.1869 127.346 45.3799 127.332 45.5762C127.332 45.7202 127.321 45.8822 127.3 46.0622C127.3 46.2404 127.3 46.4294 127.3 46.6022C127.3 46.775 127.3 46.9856 127.3 47.1692C127.3 47.3528 127.3 47.5202 127.332 47.6714C127.352 48.058 127.505 48.4259 127.764 48.7136C127.918 48.8599 128.101 48.9721 128.301 49.0428C128.501 49.1135 128.714 49.1412 128.925 49.124C129.136 49.1418 129.348 49.1144 129.547 49.0436C129.746 48.9729 129.928 48.8603 130.081 48.7136C130.335 48.4266 130.488 48.0645 130.518 47.6822V47.6714Z" fill={brandColor}/>
<Path d="M138.051 42.2338C138.55 42.2276 139.047 42.2875 139.531 42.412C139.931 42.5185 140.307 42.7019 140.638 42.952C140.945 43.1891 141.188 43.4991 141.345 43.8538C141.514 44.255 141.597 44.6875 141.588 45.1228C141.609 45.6711 141.474 46.2141 141.199 46.6888C140.933 47.1078 140.548 47.437 140.092 47.6338L141.647 50.62C141.673 50.6628 141.687 50.7109 141.691 50.7604C141.69 50.797 141.682 50.8331 141.667 50.8665C141.653 50.8999 141.631 50.93 141.604 50.9548C141.579 50.9809 141.549 51.0016 141.515 51.0155C141.482 51.0295 141.446 51.0364 141.41 51.0358H139.703C139.639 51.0424 139.575 51.0356 139.513 51.0161C139.452 50.9966 139.396 50.9647 139.347 50.9224C139.281 50.855 139.225 50.7786 139.18 50.6956L137.786 47.9956H136.62V50.6956C136.617 50.785 136.581 50.87 136.517 50.9332C136.454 50.9964 136.369 51.0331 136.28 51.0358H134.66C134.57 51.0331 134.486 50.9964 134.422 50.9332C134.359 50.87 134.322 50.785 134.32 50.6956V42.5956C134.322 42.5063 134.359 42.4213 134.422 42.3581C134.486 42.2949 134.57 42.2582 134.66 42.2554L138.051 42.2338ZM136.631 46.0138H138.051C138.353 46.026 138.654 45.957 138.92 45.814C139.041 45.7371 139.137 45.628 139.198 45.4991C139.259 45.3702 139.282 45.2267 139.266 45.085C139.282 44.9442 139.258 44.8016 139.197 44.6736C139.136 44.5457 139.04 44.4375 138.92 44.3614C138.654 44.2184 138.353 44.1495 138.051 44.1616H136.62L136.631 46.0138Z" fill={brandColor}/>
<Path d="M149.834 51.0195C149.788 51.0201 149.743 51.0112 149.702 50.9936C149.66 50.9759 149.622 50.9498 149.591 50.9169C149.559 50.886 149.534 50.849 149.518 50.8081C149.501 50.7673 149.493 50.7234 149.494 50.6793V49.3995H145.541C145.497 49.4003 145.453 49.3921 145.412 49.3754C145.371 49.3587 145.334 49.3338 145.303 49.3023C145.27 49.271 145.244 49.2333 145.227 49.1915C145.209 49.1497 145.2 49.1047 145.201 49.0593V47.7309C145.194 47.538 145.251 47.3483 145.363 47.1909L149.116 42.4605C149.172 42.3871 149.242 42.3248 149.321 42.2769C149.404 42.2458 149.492 42.2311 149.58 42.2337H151.475C151.52 42.2329 151.564 42.2416 151.605 42.2593C151.646 42.277 151.683 42.3032 151.713 42.3363C151.745 42.3669 151.771 42.4038 151.789 42.4446C151.806 42.4854 151.815 42.5294 151.816 42.5739V47.3907H152.896C152.985 47.3923 153.071 47.4291 153.133 47.4933C153.165 47.5242 153.19 47.5612 153.206 47.6021C153.223 47.6429 153.231 47.6868 153.23 47.7309V49.0593C153.231 49.1499 153.196 49.2372 153.133 49.3023C153.102 49.3333 153.065 49.3579 153.024 49.3746C152.983 49.3912 152.94 49.3997 152.896 49.3995H151.816V50.6793C151.815 50.7238 151.806 50.7678 151.789 50.8086C151.771 50.8494 151.745 50.8863 151.713 50.9169C151.683 50.9499 151.646 50.9762 151.605 50.9939C151.564 51.0116 151.52 51.0203 151.475 51.0195H149.834ZM149.58 47.3907V45.0849L147.749 47.3907H149.58Z" fill={brandColor}/>
<Path d="M157.95 42.1203C158.503 42.1076 159.053 42.2011 159.57 42.3957C159.992 42.561 160.375 42.813 160.693 43.1355C160.988 43.4447 161.214 43.8127 161.357 44.2155C161.504 44.6351 161.591 45.0731 161.617 45.5169C161.617 45.8733 161.617 46.2513 161.617 46.6455C161.617 47.0397 161.617 47.4069 161.617 47.7255C161.591 48.1692 161.504 48.6073 161.357 49.0269C161.217 49.4308 160.99 49.7993 160.693 50.1069C160.375 50.4293 159.992 50.6814 159.57 50.8467C158.521 51.2138 157.379 51.2138 156.33 50.8467C155.908 50.6814 155.525 50.4293 155.207 50.1069C154.91 49.7993 154.683 49.4308 154.543 49.0269C154.396 48.6073 154.309 48.1692 154.283 47.7255C154.283 47.3853 154.283 47.0181 154.283 46.6455C154.283 46.2729 154.283 45.8733 154.283 45.5169C154.309 45.0731 154.396 44.6351 154.543 44.2155C154.685 43.8127 154.912 43.4447 155.207 43.1355C155.525 42.813 155.908 42.561 156.33 42.3957C156.847 42.2011 157.397 42.1076 157.95 42.1203ZM159.3 47.6823C159.332 46.9695 159.332 46.2675 159.3 45.5709C159.286 45.3774 159.254 45.1857 159.203 44.9985C159.163 44.8323 159.089 44.6761 158.987 44.5395C158.878 44.4061 158.739 44.3006 158.582 44.2317C158.383 44.1499 158.17 44.1112 157.955 44.1183C157.741 44.1117 157.528 44.1503 157.329 44.2317C157.171 44.3006 157.033 44.4061 156.924 44.5395C156.822 44.677 156.746 44.8328 156.703 44.9985C156.648 45.1848 156.618 45.377 156.611 45.5709C156.573 46.2742 156.573 46.979 156.611 47.6823C156.62 47.877 156.647 48.0705 156.692 48.2601C156.736 48.4265 156.813 48.5825 156.919 48.7191C157.029 48.8512 157.17 48.9549 157.329 49.0215C157.528 49.1028 157.741 49.1415 157.955 49.1349C158.17 49.142 158.383 49.1033 158.582 49.0215C158.741 48.9549 158.881 48.8512 158.992 48.7191C159.097 48.5825 159.174 48.4265 159.219 48.2601C159.264 48.0705 159.291 47.877 159.3 47.6823Z" fill={brandColor}/>
<Path d="M167.287 51.0196C167.197 51.0169 167.112 50.9802 167.049 50.917C166.986 50.8538 166.949 50.7688 166.946 50.6794V49.3996H162.994C162.949 49.4005 162.906 49.3923 162.865 49.3756C162.824 49.3588 162.787 49.334 162.756 49.3024C162.692 49.2378 162.655 49.1507 162.653 49.0594V47.731C162.646 47.5372 162.705 47.3466 162.821 47.191L166.568 42.4606C166.625 42.3856 166.697 42.3231 166.779 42.277C166.86 42.2454 166.946 42.2306 167.033 42.2338H168.928C169.018 42.2365 169.103 42.2732 169.166 42.3365C169.229 42.3997 169.266 42.4847 169.268 42.574V47.3908H170.348C170.438 47.3935 170.523 47.4302 170.586 47.4935C170.649 47.5567 170.686 47.6417 170.689 47.731V49.0594C170.687 49.1507 170.651 49.2378 170.586 49.3024C170.555 49.334 170.518 49.3588 170.477 49.3756C170.436 49.3923 170.393 49.4005 170.348 49.3996H169.268V50.6794C169.266 50.7688 169.229 50.8538 169.166 50.917C169.103 50.9802 169.018 51.0169 168.928 51.0196H167.287ZM167.011 47.3908V45.085L165.181 47.3908H167.011Z" fill={brandColor}/>
</Svg>

                <Text className="text-color-body font-urbanist text-base mt-4">
                  Não encontramos resultados para esse tipo de busca. Tente novamente.
                </Text>
                </View>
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
                    <Text className="text-color-body font-urbanist text-base px-2">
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
                    <Text className="text-color-body font-urbanist text-base px-2">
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

      <Modal
        isVisible={carregandoIABusca}
        backdropOpacity={0.75}
        backdropColor="#000000"
        coverScreen={true}
        statusBarTranslucent={true}
        style={{ margin: 0, alignItems: "center", justifyContent: "center" }}
        onModalHide={() => {
          if (abrirFiltrosAposLoadingRef.current) {
            abrirFiltrosAposLoadingRef.current = false;
            setFiltrosIAVisiveis(true);
          }
        }}
      >
        <View className="w-[92%] max-w-[430px] rounded-[32px] bg-color-background px-6 py-8">
          <View style={{ width: "100%", height: 36, justifyContent: "center" }}>
            <View style={{
              position: "absolute", left: 0, right: 0,
              height: 14, backgroundColor: "#2a2a2a", borderRadius: 7, overflow: "hidden",
            }}>
              <Animated.View style={{
                height: "100%",
                backgroundColor: "#16a34a",
                borderRadius: 7,
                width: buscaAnimRef.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["5%", "90%"],
                }),
              }} />
            </View>
            <Animated.View style={{
              position: "absolute",
              right: buscaAnimRef.interpolate({
                inputRange: [0, 1],
                outputRange: ["95%", "10%"],
              }),
            }}>
              <Animated.Text style={{
                fontSize: 28,
                transform: [{
                  rotate: rodarBuscaRef.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0deg", "360deg"],
                  }),
                }],
              }}>⚽</Animated.Text>
            </Animated.View>
          </View>
          <Text style={{ color: "#aaa", fontStyle: "italic", textAlign: "center", marginTop: 16, fontSize: 14 }}>
            {mensagemIABusca}
          </Text>
        </View>
      </Modal>

      <Modal
        isVisible={filtrosIAVisiveis}
        onBackdropPress={() => setFiltrosIAVisiveis(false)}
        onBackButtonPress={() => setFiltrosIAVisiveis(false)}
        animationIn="zoomIn"
        animationOut="zoomOut"
        animationInTiming={220}
        animationOutTiming={180}
        backdropOpacity={0.75}
        backdropColor="#000000"
        coverScreen={true}
        statusBarTranslucent={true}
        style={{ margin: 0, alignItems: "center", justifyContent: "center" }}
      >
        <View style={{ width: "92%", maxWidth: 430, borderRadius: 32, backgroundColor: "#2a2a2a", paddingHorizontal: 24, paddingTop: 28, paddingBottom: 20 }}>
          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "600", marginBottom: 20 }}>
            Filtros identificados
          </Text>

          {!filtrosIA.busca && !filtrosIA.modalidade && !filtrosIA.categoria && !filtrosIA.dias && !filtrosIA.horario ? (
            <Text style={{ color: "#aaa", fontSize: 15, textAlign: "center", marginBottom: 24 }}>
              Nenhum filtro identificado
            </Text>
          ) : (
            <View style={{ gap: 10, marginBottom: 24 }}>
              {filtrosIA.busca ? (
                <View style={{ backgroundColor: "#3a3a3a", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Search size={18} color={brandColor} />
                  <Text style={{ color: "#fff", fontSize: 15, flex: 1 }}>Nome: {filtrosIA.busca}</Text>
                </View>
              ) : null}
              {filtrosIA.modalidade ? (
                <View style={{ backgroundColor: "#3a3a3a", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Trophy size={18} color={brandColor} />
                  <Text style={{ color: "#fff", fontSize: 15, flex: 1 }}>Modalidade: {filtrosIA.modalidade}</Text>
                </View>
              ) : null}
              {filtrosIA.categoria ? (
                <View style={{ backgroundColor: "#3a3a3a", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Users size={18} color={brandColor} />
                  <Text style={{ color: "#fff", fontSize: 15, flex: 1 }}>Categoria: {filtrosIA.categoria}</Text>
                </View>
              ) : null}
              {filtrosIA.dias?.length ? (
                <View style={{ backgroundColor: "#3a3a3a", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <CalendarDays size={18} color={brandColor} />
                  <Text style={{ color: "#fff", fontSize: 15, flex: 1 }}>
                    {"Dias: " + filtrosIA.dias.map((d) => (
                      { seg: "Segunda", ter: "Terça", qua: "Quarta", qui: "Quinta", sex: "Sexta", sab: "Sábado", dom: "Domingo" }[d] ?? d
                    )).join(", ")}
                  </Text>
                </View>
              ) : null}
              {filtrosIA.horario ? (
                <View style={{ backgroundColor: "#3a3a3a", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <Clock3 size={18} color={brandColor} />
                  <Text style={{ color: "#fff", fontSize: 15, flex: 1 }}>Horário: {filtrosIA.horario}</Text>
                </View>
              ) : null}
            </View>
          )}

          <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity
              onPress={() => setFiltrosIAVisiveis(false)}
              style={{ flex: 1, paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: "#555", alignItems: "center" }}
            >
              <Text style={{ color: "#ccc", fontSize: 15, fontWeight: "500" }}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={aplicarFiltrosIA}
              style={{ flex: 1, paddingVertical: 14, borderRadius: 16, backgroundColor: "#16a34a", alignItems: "center" }}
            >
              <Text style={{ color: "#fff", fontSize: 15, fontWeight: "600" }}>Aplicar filtros</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

