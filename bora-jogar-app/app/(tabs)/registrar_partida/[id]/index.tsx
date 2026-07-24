import React, { useEffect, useRef, useState } from "react";
import {
  View,
  ScrollView,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { MaterialIcons, MaterialCommunityIcons } from "@expo/vector-icons";
import { FontAwesome } from "@expo/vector-icons";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import { SportShoe, RectangleVertical } from "lucide-react-native";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import Header from "@/components/header";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";

interface Jogador {
  ID_jogador: number;
  NM_jogador: string;
  sobrenome: string;
  posicao: string | null;
  foto: string | null;
}

interface JogadorAPI {
  ID_jogador: number;
  NM_jogador: string;
  sobrenome: string;
  posicao?: string | null;
  foto?: string | null;
}

interface ConviteInfo {
  DT_partida: string | null;
  local: string | null;
  modalidade: string | null;
  adversarioNome: string;
  adversarioFoto: string | null;
  adversarioId: number | null;
}

interface GolInfo {
  autorId: number | null;
  autorNome: string | null;
  assistenteId: number | null;
  assistenteNome: string | null;
  golContra: boolean;
}

interface JogadorStats {
  defesas: number;
  finalizacoes: number;
  cartoesAmarelos: number;
  cartaoVermelho: boolean;
}
interface EventoIA {
  tipo: string;
  ID_jogador_principal?: number | null;
  NM_jogador_principal?: string | null;
  sobrenome_principal?: string | null;
  ID_jogador_secundario?: number | null;
  NM_jogador_secundario?: string | null;
  sobrenome_secundario?: string | null;
  minuto?: number | null;
  quantidade?: number | null;
}

const MENSAGENS_PROCESSAMENTO = [
  "Contando os gols...",
  "Analisando os cartões...",
  "Conferindo o placar...",
  "Identificando os jogadores...",
  "Registrando as defesas...",
  "Checando as assistências...",
  "Calculando as finalizações...",
];

export default function RegistrarPartida() {
  const {
    id,
    convidadoId,
    convidadoNome,
    convidadoSobrenome,
    convidadoPosicao,
    convidadoFoto,
  } = useLocalSearchParams<{
    id: string;
    convidadoId?: string;
    convidadoNome?: string;
    convidadoSobrenome?: string;
    convidadoPosicao?: string;
    convidadoFoto?: string;
  }>();
  const { team } = useTeam();
  const [carregando, setCarregando] = useState(true);
  const [jogadores, setJogadores] = useState<Jogador[]>([]);
  const [conviteInfo, setConviteInfo] = useState<ConviteInfo | null>(null);
  const [golsMeuTime, setGolsMeuTime] = useState("");
  const [golsAdversario, setGolsAdversario] = useState("");
  const [jogouIds, setJogouIds] = useState<Set<number>>(new Set());
  const [convidadoIds, setConvidadoIds] = useState<Set<number>>(new Set());
  const [gols, setGols] = useState<GolInfo[]>([]);
  const [statsMap, setStatsMap] = useState<Record<number, JogadorStats>>({});

  const convidadoProcessado = useRef<string | null>(null);

  useEffect(() => {
    if (!convidadoId || convidadoId === convidadoProcessado.current) return;
    convidadoProcessado.current = convidadoId;
    const novoId = Number(convidadoId);
    setJogadores((prev) => {
      if (prev.some((j) => j.ID_jogador === novoId)) return prev;
      return [
        ...prev,
        {
          ID_jogador: novoId,
          NM_jogador: convidadoNome ?? "Convidado",
          sobrenome: convidadoSobrenome ?? "",
          posicao: convidadoPosicao || null,
          foto: convidadoFoto || null,
        },
      ];
    });
    setJogouIds((prev) => new Set([...prev, novoId]));
    setConvidadoIds((prev) => new Set([...prev, novoId]));
    setStatsMap((prev) => ({
      ...prev,
      [novoId]: { defesas: 0, finalizacoes: 0, cartoesAmarelos: 0, cartaoVermelho: false },
    }));
  }, [convidadoId]);

  // popup gol
  const [golPopupIndex, setGolPopupIndex] = useState<number | null>(null);
  const [popupAutorId, setPopupAutorId] = useState<number | null>(null);
  const [popupAssistenteId, setPopupAssistenteId] = useState<number | null>(null);
  const [popupGolContra, setPopupGolContra] = useState(false);

  // popup stats jogador
  const [statsPopupId, setStatsPopupId] = useState<number | null>(null);

  // popups de confirmação finais
  const [confirmarPopupVisivel, setConfirmarPopupVisivel] = useState(false);
  const [naoOcorreuPopupVisivel, setNaoOcorreuPopupVisivel] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [popupDefesas, setPopupDefesas] = useState(0);
  const [popupFinalizacoes, setPopupFinalizacoes] = useState(0);
  const [popupCartoesAmarelos, setPopupCartoesAmarelos] = useState(0);
  const [popupCartaoVermelho, setPopupCartaoVermelho] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [carregandoIA, setCarregandoIA] = useState(false);
  const [iaModalVisivel, setIaModalVisivel] = useState(false);
  const [mensagemIA, setMensagemIA] = useState("");
  const [eventosIA, setEventosIA] = useState<EventoIA[]>([]);
  const [transcricaoIA, setTranscricaoIA] = useState("");
  const [placarIA, setPlacarIA] = useState<{ meuTime: number | null; adversario: number | null } | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const bolaRef = useRef(new Animated.Value(0)).current;
  const rodarBolaRef = useRef(new Animated.Value(0)).current;

  function iniciarAnimacaoBola() {
    Animated.timing(bolaRef, {
      toValue: 0.88,
      duration: 12000,
      easing: Easing.out(Easing.exp),
      useNativeDriver: false,
    }).start();
    Animated.loop(
      Animated.timing(rodarBolaRef, {
        toValue: 1,
        duration: 800,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }

  function pararAnimacaoBola() {
    bolaRef.stopAnimation();
    bolaRef.setValue(0);
    rodarBolaRef.stopAnimation();
    rodarBolaRef.setValue(0);
  }

  useEffect(() => {
    if (!team || !id) return;

    const fromRegistrar = team.convitesRegistrar?.find(
      (c) => String(c.ID_convite) === String(id)
    );

    if (fromRegistrar) {
      const raw = fromRegistrar as any;
      const modalidadeStr: string | null =
        typeof raw.modalidade === "string"
          ? raw.modalidade
          : raw.modalidade?.modalidade ?? null;
      setConviteInfo({
        DT_partida: fromRegistrar.DT_partida ?? null,
        local: fromRegistrar.local ?? null,
        modalidade: modalidadeStr,
        adversarioNome: fromRegistrar.adversario?.NM_time ?? "—",
        adversarioFoto: fromRegistrar.adversario?.foto ?? null,
        adversarioId: fromRegistrar.adversario?.ID_time ?? null,
      });
    } else {
      const fromPendentes = team.convitesPendentes?.find(
        (c) => String(c.ID_convite) === String(id)
      );
      if (fromPendentes) {
        const adversario =
          fromPendentes.ID_time_enviou === team.ID_time
            ? fromPendentes.time_recebeu
            : fromPendentes.time_enviou;
        const adversarioId =
          fromPendentes.ID_time_enviou === team.ID_time
            ? fromPendentes.ID_time_recebeu
            : fromPendentes.ID_time_enviou;
        const rawP = fromPendentes as any;
        const modalidadeStr: string | null =
          typeof rawP.modalidade === "string"
            ? rawP.modalidade
            : rawP.modalidade?.modalidade ?? null;
        setConviteInfo({
          DT_partida: fromPendentes.DT_partida ?? null,
          local: fromPendentes.local ?? null,
          modalidade: modalidadeStr,
          adversarioNome: adversario?.NM_time ?? "—",
          adversarioFoto: adversario?.Anexo?.public_url ?? null,
          adversarioId,
        });
      }
    }

    setCarregando(true);
    api
      .get<JogadorAPI[]>(`/time/jogadores/${team.ID_time}`)
      .then((res) => {
        const lista: Jogador[] = (res.data ?? []).map((j) => ({
          ID_jogador: j.ID_jogador,
          NM_jogador: j.NM_jogador,
          sobrenome: j.sobrenome,
          posicao: j.posicao ?? null,
          foto: j.foto ?? null,
        }));
        setJogadores(lista);
        setJogouIds(new Set(lista.map((j) => j.ID_jogador)));
        const defaultStats: Record<number, JogadorStats> = {};
        lista.forEach((j) => {
          defaultStats[j.ID_jogador] = { defesas: 0, finalizacoes: 0, cartoesAmarelos: 0, cartaoVermelho: false };
        });
        setStatsMap(defaultStats);
        setCarregando(false);
      })
      .catch(() => { setJogadores([]); setCarregando(false); });
  }, [team, id]);

  useEffect(() => {
    const count = parseInt(golsMeuTime) || 0;
    setGols((prev) => {
      if (count === prev.length) return prev;
      if (count > prev.length) {
        const extras = Array.from({ length: count - prev.length }, () => ({
          autorId: null, autorNome: null,
          assistenteId: null, assistenteNome: null,
          golContra: false,
        }));
        return [...prev, ...extras];
      }
      return prev.slice(0, count);
    });
  }, [golsMeuTime]);

  function toggleJogou(jogadorId: number) {
    setJogouIds((prev) => {
      const next = new Set(prev);
      if (next.has(jogadorId)) next.delete(jogadorId);
      else next.add(jogadorId);
      return next;
    });
  }

  function abrirPopupGol(index: number) {
    const gol = gols[index];
    setPopupAutorId(gol.autorId);
    setPopupAssistenteId(gol.assistenteId);
    setPopupGolContra(gol.golContra);
    setGolPopupIndex(index);
  }

  function confirmarGol() {
    if (golPopupIndex === null) return;
    const autorJogador = jogadores.find((j) => j.ID_jogador === popupAutorId);
    const assistenteJogador = jogadores.find((j) => j.ID_jogador === popupAssistenteId);
    setGols((prev) => {
      const next = [...prev];
      next[golPopupIndex] = {
        autorId: popupGolContra ? null : popupAutorId,
        autorNome: popupGolContra ? null : autorJogador ? `${autorJogador.NM_jogador} ${autorJogador.sobrenome}` : null,
        assistenteId: popupGolContra ? null : popupAssistenteId,
        assistenteNome: popupGolContra ? null : assistenteJogador ? `${assistenteJogador.NM_jogador} ${assistenteJogador.sobrenome}` : null,
        golContra: popupGolContra,
      };
      return next;
    });
    setGolPopupIndex(null);
  }

  function abrirPopupStats(jogadorId: number) {
    const s = statsMap[jogadorId] ?? { defesas: 0, finalizacoes: 0, cartoesAmarelos: 0, cartaoVermelho: false };
    setPopupDefesas(s.defesas);
    setPopupFinalizacoes(s.finalizacoes);
    setPopupCartoesAmarelos(s.cartoesAmarelos);
    setPopupCartaoVermelho(s.cartaoVermelho);
    setStatsPopupId(jogadorId);
  }

  function confirmarStats() {
    if (statsPopupId === null) return;
    setStatsMap((prev) => ({
      ...prev,
      [statsPopupId]: {
        defesas: popupDefesas,
        finalizacoes: popupFinalizacoes,
        cartoesAmarelos: popupCartoesAmarelos,
        cartaoVermelho: popupCartaoVermelho,
      },
    }));
    setStatsPopupId(null);
  }

  async function confirmarPartida() {
    setConfirmarPopupVisivel(false);
    setEnviando(true);
    try {
      const golsTimeUm = parseInt(golsMeuTime) || 0;
      const golsTimeDois = parseInt(golsAdversario) || 0;

      const adversarioId = conviteInfo?.adversarioId ?? null;

      const partidaRes = await api.post("/partida", {
        ID_time_um: team!.ID_time,
        ID_time_dois: adversarioId,
        gols_time_um: golsTimeUm,
        gols_time_dois: golsTimeDois,
        ID_convite: Number(id),
        confirmado: false,
        ID_time_registrou: team!.ID_time,
      });

      const idPartida = (partidaRes.data as any).ID_partida;

      for (const jogadorId of Array.from(jogouIds)) {
        await api.post(`/partida/${idPartida}/jogador`, {
          ID_jogador: jogadorId,
          ID_time: team!.ID_time,
          substituido: false,
          finalizacoes: statsMap[jogadorId]?.finalizacoes ?? 0,
        });
      }

      for (const gol of gols) {
        await api.post(`/partida/${idPartida}/gol`, {
          tipo: gol.golContra ? "contra" : "normal",
          ID_time: team!.ID_time,
          ...(gol.autorId != null && { ID_goleador: gol.autorId }),
          ...(gol.assistenteId != null && { ID_assistente: gol.assistenteId }),
        });
      }

      for (const jogadorId of Array.from(jogouIds)) {
        const defesas = statsMap[jogadorId]?.defesas ?? 0;
        if (defesas > 0) {
          await api.post(`/partida/${idPartida}/defesa`, {
            ID_goleiro: jogadorId,
            quantidade: defesas,
          });
        }
      }

      for (const jogadorId of Array.from(jogouIds)) {
        const stats = statsMap[jogadorId];

        const qtdAmarelos = stats?.cartoesAmarelos ?? 0;
        for (let i = 0; i < qtdAmarelos; i++) {
          await api.post(`/partida/${idPartida}/cartao`, {
            ID_jogador: jogadorId,
            tipo: "amarelo",
          });
        }

        if (stats?.cartaoVermelho) {
          await api.post(`/partida/${idPartida}/cartao`, {
            ID_jogador: jogadorId,
            tipo: "vermelho",
          });
        }
      }

      router.back();
    } catch {
      Alert.alert("Erro", "Não foi possível registrar a partida. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  async function naoOcorreu() {
    setNaoOcorreuPopupVisivel(false);
    setEnviando(true);
    try {
      await api.delete(`/time/convite/${id}`);
      router.back();
    } catch {
      Alert.alert("Erro", "Não foi possível registrar a partida como não ocorrida. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  async function toggleGravacao() {
    if (!gravando) {
      try {
        const { status } = await Audio.requestPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permissão negada", "É necessário permitir o acesso ao microfone para gravar áudio.");
          return;
        }
        await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
        const { recording } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY
        );
        recordingRef.current = recording;
        setGravando(true);
      } catch {
        Alert.alert("Erro", "Não foi possível iniciar a gravação. Verifique as permissões de microfone.");
      }
    } else {
      const recording = recordingRef.current;
      if (!recording) return;
      try {
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        recordingRef.current = null;
        setGravando(false);
        if (uri) await enviarAudioIA(uri);
      } catch {
        Alert.alert("Erro", "Não foi possível finalizar a gravação.");
        recordingRef.current = null;
        setGravando(false);
      }
    }
  }

  async function enviarAudioIA(uri: string) {
    setCarregandoIA(true);
    setIaModalVisivel(true);
    setMensagemIA(MENSAGENS_PROCESSAMENTO[0]);
    iniciarAnimacaoBola();
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % MENSAGENS_PROCESSAMENTO.length;
      setMensagemIA(MENSAGENS_PROCESSAMENTO[i]);
    }, 1500);
    try {
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: "base64" as any,
      });
      const res = await api.post(`/ia/convite/${id}/audio`, {
        idTime: team!.ID_time,
        audioBase64: base64,
        mimeType: "audio/m4a",
        jogadores: jogadores.map((j) => ({
          ID_jogador: j.ID_jogador,
          NM_jogador: j.NM_jogador,
          sobrenome: j.sobrenome,
          posicao: j.posicao ?? null,
        })),
      });
      clearInterval(interval);
      pararAnimacaoBola();
      const data = res.data as any;
      setEventosIA(data.eventos ?? []);
      setTranscricaoIA(data.transcricao ?? "");
      setPlacarIA(data.placar ?? null);
    } catch (error: any) {
      clearInterval(interval);
      pararAnimacaoBola();
      console.error("Erro ao processar áudio:", error?.response?.status, error?.response?.data, error?.message);
      Alert.alert("Erro", "Não foi possível processar o áudio. Tente novamente.");
      setIaModalVisivel(false);
    } finally {
      setCarregandoIA(false);
    }
  }

  function aplicarEventosIA(eventos: EventoIA[]) {
    setIaModalVisivel(false);
    const golsNovos: GolInfo[] = [];
    for (const evento of eventos) {
      if (evento.tipo === "gol") {
        const autorId = evento.ID_jogador_principal ?? null;
        const autorJogador = autorId ? jogadores.find((j) => j.ID_jogador === autorId) : null;
        const assistenteId = evento.ID_jogador_secundario ?? null;
        const assistenteJogador = assistenteId ? jogadores.find((j) => j.ID_jogador === assistenteId) : null;
        golsNovos.push({
          autorId,
          autorNome: autorJogador ? `${autorJogador.NM_jogador} ${autorJogador.sobrenome}` : null,
          assistenteId,
          assistenteNome: assistenteJogador ? `${assistenteJogador.NM_jogador} ${assistenteJogador.sobrenome}` : null,
          golContra: false,
        });
      } else if (evento.tipo === "defesa") {
        const jogId = evento.ID_jogador_principal;
        if (jogId != null) {
          setStatsMap((prev) => {
            if (!prev[jogId]) return prev;
            return { ...prev, [jogId]: { ...prev[jogId], defesas: prev[jogId].defesas + (evento.quantidade ?? 1) } };
          });
        }
      } else if (evento.tipo === "cartao_amarelo") {
        const jogId = evento.ID_jogador_principal;
        if (jogId != null) {
          setStatsMap((prev) => {
            if (!prev[jogId]) return prev;
            return { ...prev, [jogId]: { ...prev[jogId], cartoesAmarelos: Math.min(2, prev[jogId].cartoesAmarelos + 1) } };
          });
        }
      } else if (evento.tipo === "cartao_vermelho") {
        const jogId = evento.ID_jogador_principal;
        if (jogId != null) {
          setStatsMap((prev) => {
            if (!prev[jogId]) return prev;
            return { ...prev, [jogId]: { ...prev[jogId], cartaoVermelho: true } };
          });
        }
      }
    }
    if (golsNovos.length > 0) {
      setGols((prev) => [...prev, ...golsNovos]);
      if (!placarIA) {
        setGolsMeuTime((prev) => String((parseInt(prev) || 0) + golsNovos.length));
      }
    }
    if (placarIA) {
      if (placarIA.meuTime !== null) setGolsMeuTime(String(placarIA.meuTime));
      if (placarIA.adversario !== null) setGolsAdversario(String(placarIA.adversario));
    }
  }

  function formatarData(iso: string | null | undefined): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC" });
  }

  function formatarHora(iso: string | null | undefined): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  }

  const nomeMeuTime = team?.NM_time ?? "—";
  const fotoMeuTime = team?.anexo?.public_url ?? null;
  const nomeAdversario = conviteInfo?.adversarioNome ?? "—";
  const fotoAdversario = conviteInfo?.adversarioFoto ?? null;
  const jogadoresQueJogaram = jogadores.filter((j) => jogouIds.has(j.ID_jogador));

  const statsPopupJogador = jogadores.find((j) => j.ID_jogador === statsPopupId) ?? null;
  const golsDoPopupJogador = gols.filter((g) => !g.golContra && g.autorId === statsPopupId).length;
  const assistenciasDoPopupJogador = gols.filter((g) => !g.golContra && g.assistenteId === statsPopupId).length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
      <Header titulo="Registrar partida" mostrarVoltar onPressVoltar={() => router.back()} />

      {(carregando || enviando) ? (
        <ActivityIndicator color="#25C552" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>

          {/* PLACAR */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 24, marginBottom: 24, gap: 12 }}>
            <View style={{ alignItems: "center", flex: 1 }}>
              <Text style={{ color: "#AAAAAA", fontSize: 11, marginBottom: 4 }} numberOfLines={1}>{nomeMeuTime}</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {fotoMeuTime ? (
                <Image source={{ uri: fotoMeuTime }} style={{ width: 36, height: 36, borderRadius: 18 }} />
              ) : (
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center" }}>
                  <FontAwesome name="shield" size={18} color="#EDEDED" />
                </View>
              )}
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <TextInput
                  value={golsMeuTime}
                  onChangeText={(v) => setGolsMeuTime(v.replace(/\D/g, "").slice(0, 2))}
                  keyboardType="number-pad" maxLength={2} placeholder="—" placeholderTextColor="#888888"
                  style={{ width: 40, height: 40, backgroundColor: "#444444", borderRadius: 8, color: "#EDEDED", fontSize: 20, fontWeight: "bold", textAlign: "center" }}
                />
                <Text style={{ color: "#EDEDED", fontSize: 18, fontWeight: "bold" }}>x</Text>
                <TextInput
                  value={golsAdversario}
                  onChangeText={(v) => setGolsAdversario(v.replace(/\D/g, "").slice(0, 2))}
                  keyboardType="number-pad" maxLength={2} placeholder="—" placeholderTextColor="#888888"
                  style={{ width: 40, height: 40, backgroundColor: "#444444", borderRadius: 8, color: "#EDEDED", fontSize: 20, fontWeight: "bold", textAlign: "center" }}
                />
              </View>
              {fotoAdversario ? (
                <Image source={{ uri: fotoAdversario }} style={{ width: 36, height: 36, borderRadius: 18 }} />
              ) : (
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center" }}>
                  <FontAwesome name="shield" size={18} color="#EDEDED" />
                </View>
              )}
            </View>
            <View style={{ alignItems: "center", flex: 1 }}>
              <Text style={{ color: "#AAAAAA", fontSize: 11, marginBottom: 4 }} numberOfLines={1}>{nomeAdversario}</Text>
            </View>
          </View>

          {/* INFOS DA PARTIDA */}
          {[
            { icone: "calendar-today", rotulo: "Data", valor: formatarData(conviteInfo?.DT_partida) },
            { icone: "schedule", rotulo: "Horário", valor: formatarHora(conviteInfo?.DT_partida) },
            { icone: "location-on", rotulo: "Local", valor: conviteInfo?.local ?? "—" },
            { icone: "sports-soccer", rotulo: "Modalidade", valor: conviteInfo?.modalidade ?? "—" },
          ].map((item) => (
            <View key={item.rotulo} style={{ marginBottom: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <MaterialIcons name={item.icone as any} size={18} color="#25C552" />
                <Text style={{ color: "#AAAAAA", fontSize: 13 }}>{item.rotulo}</Text>
              </View>
              <Text style={{ color: "#EDEDED", fontSize: 15, marginTop: 2, marginLeft: 26 }}>{item.valor}</Text>
            </View>
          ))}

          {/* JOGADORES */}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8, marginBottom: 12 }}>
            <Text style={{ color: "#EDEDED", fontSize: 16, fontWeight: "bold" }}>Jogadores</Text>
            <Text style={{ color: "#AAAAAA", fontSize: 13 }}>Jogou</Text>
          </View>

          {jogadores.length === 0 ? (
            <Text style={{ color: "#AAAAAA", fontSize: 14, marginBottom: 16 }}>Nenhum jogador registrado.</Text>
          ) : (
            jogadores.map((jogador) => {
              const jogou = jogouIds.has(jogador.ID_jogador);
              const eConvidado = convidadoIds.has(jogador.ID_jogador);
              const s = statsMap[jogador.ID_jogador];
              const golsJ = gols.filter((g) => !g.golContra && g.autorId === jogador.ID_jogador).length;
              const assistJ = gols.filter((g) => !g.golContra && g.assistenteId === jogador.ID_jogador).length;
              return (
                <View
                  key={jogador.ID_jogador}
                  style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#444444", gap: 12 }}
                >
                  <TouchableOpacity
                    onPress={() => abrirPopupStats(jogador.ID_jogador)}
                    style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 12 }}
                  >
                    {jogador.foto ? (
                      <Image source={{ uri: jogador.foto }} style={{ width: 44, height: 44, borderRadius: 22 }} />
                    ) : (
                      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center" }}>
                        <FontAwesome name="user" size={22} color="#EDEDED" />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <Text style={{ color: "#EDEDED", fontSize: 15, fontWeight: "600" }}>
                          {jogador.NM_jogador} {jogador.sobrenome}
                        </Text>
                        {eConvidado && (
                          <View style={{ backgroundColor: "#1A3A2A", borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 }}>
                            <Text style={{ color: "#25C552", fontSize: 10, fontWeight: "700" }}>CONVIDADO</Text>
                          </View>
                        )}
                      </View>
                      <Text style={{ color: "#AAAAAA", fontSize: 13 }}>{jogador.posicao ?? "Sem posição"}</Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginRight: 4 }}>
                      {golsJ > 0 && (
                        <View style={{ position: "relative" }}>
                          <FontAwesome6 name="futbol" size={18} color="#25C552" />
                          {golsJ > 1 && (
                            <View style={{ position: "absolute", top: -5, right: -5, backgroundColor: "#25C552", borderRadius: 7, minWidth: 14, height: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 2 }}>
                              <Text style={{ color: "#FFFFFF", fontSize: 9, fontWeight: "bold" }}>{golsJ}</Text>
                            </View>
                          )}
                        </View>
                      )}
                      {assistJ > 0 && <SportShoe size={18} color="#25C552" />}
                      {s?.cartoesAmarelos >= 1 && (
                        <View style={{ position: "relative" }}>
                          <RectangleVertical size={18} color="#FFD700" fill="#FFD700" />
                          {s.cartoesAmarelos >= 2 && (
                            <View style={{ position: "absolute", top: -5, right: -6, backgroundColor: "#FFD700", borderRadius: 7, minWidth: 14, height: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 2 }}>
                              <Text style={{ color: "#333333", fontSize: 9, fontWeight: "bold" }}>2</Text>
                            </View>
                          )}
                        </View>
                      )}
                      {s?.cartaoVermelho && <RectangleVertical size={18} color="#FF3B30" fill="#FF3B30" />}
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => toggleJogou(jogador.ID_jogador)}>
                    <View style={{
                      width: 24, height: 24, borderRadius: 6, borderWidth: 2,
                      borderColor: jogou ? "#25C552" : "#888888",
                      backgroundColor: jogou ? "#25C552" : "transparent",
                      alignItems: "center", justifyContent: "center",
                    }}>
                      {jogou && <MaterialCommunityIcons name="check" size={16} color="#FFFFFF" />}
                    </View>
                  </TouchableOpacity>
                </View>
              );
            })
          )}

          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/(tabs)/buscar_convidado" as any,
                params: { from: "registrar", matchId: id },
              })
            }
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 12, marginBottom: 4, paddingVertical: 12, borderWidth: 1, borderColor: "#444444", borderRadius: 8, gap: 8 }}
          >
            <MaterialCommunityIcons name="account-plus-outline" size={20} color="#25C552" />
            <Text style={{ color: "#25C552", fontSize: 14, fontWeight: "600" }}>Adicionar convidado</Text>
          </TouchableOpacity>

          {/* GOLS */}
          {gols.length > 0 && (
            <>
              <Text style={{ color: "#EDEDED", fontSize: 16, fontWeight: "bold", marginTop: 32, marginBottom: 12 }}>Gols</Text>
              {gols.map((gol, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => abrirPopupGol(index)}
                  style={{ backgroundColor: "#3A3A3A", borderRadius: 10, padding: 14, marginBottom: 10 }}
                >
                  {gol.golContra ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <FontAwesome6 name="futbol" size={18} color="#FF3B30" />
                      <Text style={{ color: "#FF3B30", fontSize: 14, fontWeight: "600" }}>Gol contra</Text>
                    </View>
                  ) : (
                    <>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <FontAwesome6 name="futbol" size={18} color="#25C552" />
                        <Text style={{ color: gol.autorNome ? "#EDEDED" : "#666666", fontSize: 14 }}>
                          {gol.autorNome ?? "Toque para preencher"}
                        </Text>
                      </View>
                      {(gol.autorNome || gol.assistenteNome) && (
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
                          <SportShoe size={18} color="#25C552" />
                          <Text style={{ color: gol.assistenteNome ? "#EDEDED" : "#666666", fontSize: 13 }}>
                            {gol.assistenteNome ?? "Sem assistência"}
                          </Text>
                        </View>
                      )}
                    </>
                  )}
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* BOTÕES FINAIS */}
          <View style={{ marginTop: 32, gap: 12 }}>
            <TouchableOpacity
              onPress={() => setNaoOcorreuPopupVisivel(true)}
              style={{ height: 50, borderRadius: 12, borderWidth: 2, borderColor: "#25C552", alignItems: "center", justifyContent: "center" }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}>Não ocorreu</Text>
            </TouchableOpacity>
            {carregandoIA ? (
              <View style={{ height: 50, borderRadius: 12, backgroundColor: "#444444", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 10 }}>
                <ActivityIndicator color="#25C552" size="small" />
                <Text style={{ color: "#AAAAAA", fontSize: 15 }}>Processando...</Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={toggleGravacao}
                style={{ height: 50, borderRadius: 12, borderWidth: 2, borderColor: gravando ? "#FF3B30" : "#25C552", backgroundColor: gravando ? "#3A1A1A" : "transparent", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 }}
              >
                <MaterialIcons name="mic" size={22} color={gravando ? "#FF3B30" : "#25C552"} />
                <Text style={{ color: gravando ? "#FF3B30" : "#25C552", fontSize: 15, fontWeight: "600" }}>
                  {gravando ? "Parar gravação" : "Registrar por voz"}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setConfirmarPopupVisivel(true)}
              style={{ height: 50, borderRadius: 12, backgroundColor: "#25C552", alignItems: "center", justifyContent: "center" }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}>Confirmar</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
      </KeyboardAvoidingView>

      {/* POPUP GOL */}
      <Modal visible={golPopupIndex !== null} transparent animationType="fade" onRequestClose={() => setGolPopupIndex(null)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#2A2A2A", borderRadius: 14, overflow: "hidden", maxHeight: "85%" }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
              <Text style={{ color: "#EDEDED", fontSize: 16, fontWeight: "bold" }}>
                Gol {golPopupIndex !== null ? golPopupIndex + 1 : ""}
              </Text>
              <TouchableOpacity
                onPress={() => setPopupGolContra((v) => !v)}
                style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: popupGolContra ? "#FF3B30" : "#444444" }}
              >
                <FontAwesome6 name="futbol" size={14} color={popupGolContra ? "#FFFFFF" : "#AAAAAA"} />
                <Text style={{ color: popupGolContra ? "#FFFFFF" : "#AAAAAA", fontSize: 13, fontWeight: "600" }}>Gol contra</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ paddingHorizontal: 20 }} showsVerticalScrollIndicator={false}>
              {!popupGolContra ? (
                <>
                  <Text style={{ color: "#AAAAAA", fontSize: 13, fontWeight: "600", marginTop: 16, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.8 }}>Autor</Text>
                  {jogadoresQueJogaram.length === 0 ? (
                    <Text style={{ color: "#666666", fontSize: 14, marginBottom: 8 }}>Nenhum jogador disponível.</Text>
                  ) : (
                    jogadoresQueJogaram.map((j) => {
                      const sel = popupAutorId === j.ID_jogador;
                      return (
                        <TouchableOpacity key={j.ID_jogador} onPress={() => setPopupAutorId(sel ? null : j.ID_jogador)}
                          style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
                          <Text style={{ color: sel ? "#25C552" : "#EDEDED", fontSize: 14, fontWeight: sel ? "600" : "400" }}>
                            {j.NM_jogador} {j.sobrenome}
                          </Text>
                          {sel && <MaterialCommunityIcons name="check-circle" size={20} color="#25C552" />}
                        </TouchableOpacity>
                      );
                    })
                  )}
                  <Text style={{ color: "#AAAAAA", fontSize: 13, fontWeight: "600", marginTop: 20, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.8 }}>Assistente</Text>
                  <TouchableOpacity onPress={() => setPopupAssistenteId(null)}
                    style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
                    <Text style={{ color: popupAssistenteId === null ? "#25C552" : "#AAAAAA", fontSize: 14, fontWeight: popupAssistenteId === null ? "600" : "400" }}>
                      Sem assistência
                    </Text>
                    {popupAssistenteId === null && <MaterialCommunityIcons name="check-circle" size={20} color="#25C552" />}
                  </TouchableOpacity>
                  {jogadoresQueJogaram.map((j) => {
                    const sel = popupAssistenteId === j.ID_jogador;
                    return (
                      <TouchableOpacity key={j.ID_jogador} onPress={() => setPopupAssistenteId(sel ? null : j.ID_jogador)}
                        style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
                        <Text style={{ color: sel ? "#25C552" : "#EDEDED", fontSize: 14, fontWeight: sel ? "600" : "400" }}>
                          {j.NM_jogador} {j.sobrenome}
                        </Text>
                        {sel && <MaterialCommunityIcons name="check-circle" size={20} color="#25C552" />}
                      </TouchableOpacity>
                    );
                  })}
                  <View style={{ height: 20 }} />
                </>
              ) : (
                <View style={{ alignItems: "center", paddingVertical: 32, gap: 10 }}>
                  <FontAwesome6 name="futbol" size={36} color="#FF3B30" />
                  <Text style={{ color: "#FF3B30", fontSize: 16, fontWeight: "600" }}>Gol contra selecionado</Text>
                  <Text style={{ color: "#888888", fontSize: 13, textAlign: "center" }}>Toque em "Gol contra" novamente para cancelar.</Text>
                </View>
              )}
            </ScrollView>
            <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: "#3A3A3A" }}>
              <TouchableOpacity onPress={() => setGolPopupIndex(null)} style={{ flex: 1, paddingVertical: 16, alignItems: "center" }}>
                <Text style={{ color: "#25C552", fontSize: 15, fontWeight: "600" }}>Cancelar</Text>
              </TouchableOpacity>
              <View style={{ width: 1, backgroundColor: "#3A3A3A" }} />
              <TouchableOpacity onPress={confirmarGol} style={{ flex: 1, paddingVertical: 16, alignItems: "center" }}>
                <Text style={{ color: "#25C552", fontSize: 15, fontWeight: "600" }}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* POPUP STATS JOGADOR */}
      <Modal visible={statsPopupId !== null} transparent animationType="fade" onRequestClose={() => setStatsPopupId(null)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#2A2A2A", borderRadius: 14, overflow: "hidden" }}>

            {/* Header */}
            <View style={{ alignItems: "center", paddingTop: 20, paddingBottom: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
              {statsPopupJogador?.foto ? (
                <Image source={{ uri: statsPopupJogador.foto }} style={{ width: 56, height: 56, borderRadius: 28, marginBottom: 8 }} />
              ) : (
                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center", marginBottom: 8 }}>
                  <FontAwesome name="user" size={28} color="#EDEDED" />
                </View>
              )}
              <Text style={{ color: "#EDEDED", fontSize: 16, fontWeight: "bold" }}>
                {statsPopupJogador?.NM_jogador} {statsPopupJogador?.sobrenome}
              </Text>
              <Text style={{ color: "#AAAAAA", fontSize: 13, marginTop: 2 }}>
                {statsPopupJogador?.posicao ?? "Sem posição"}
              </Text>
            </View>

            <ScrollView style={{ paddingHorizontal: 20 }} showsVerticalScrollIndicator={false}>

              {/* Gols e assistências — somente leitura */}
              <View style={{ flexDirection: "row", marginTop: 16, marginBottom: 8, gap: 12 }}>
                <View style={{ flex: 1, backgroundColor: "#3A3A3A", borderRadius: 10, padding: 14, alignItems: "center", gap: 6 }}>
                  <FontAwesome6 name="futbol" size={22} color="#25C552" />
                  <Text style={{ color: "#EDEDED", fontSize: 22, fontWeight: "bold" }}>{golsDoPopupJogador}</Text>
                  <Text style={{ color: "#AAAAAA", fontSize: 12 }}>Gols</Text>
                </View>
                <View style={{ flex: 1, backgroundColor: "#3A3A3A", borderRadius: 10, padding: 14, alignItems: "center", gap: 6 }}>
                  <SportShoe size={22} color="#25C552" />
                  <Text style={{ color: "#EDEDED", fontSize: 22, fontWeight: "bold" }}>{assistenciasDoPopupJogador}</Text>
                  <Text style={{ color: "#AAAAAA", fontSize: 12 }}>Assistências</Text>
                </View>
              </View>

              {/* Defesas */}
              <StatStepper
                label="Defesas"
                value={popupDefesas}
                onDecrement={() => setPopupDefesas((v) => Math.max(0, v - 1))}
                onIncrement={() => setPopupDefesas((v) => v + 1)}
              />

              {/* Finalizações */}
              <StatStepper
                label="Finalizações"
                value={popupFinalizacoes}
                onDecrement={() => setPopupFinalizacoes((v) => Math.max(0, v - 1))}
                onIncrement={() => setPopupFinalizacoes((v) => v + 1)}
              />

              {/* Cartão amarelo */}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
                <Text style={{ color: "#EDEDED", fontSize: 14 }}>Cartão amarelo</Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <TouchableOpacity onPress={() => setPopupCartoesAmarelos((v) => (v >= 1 ? 0 : 1))}>
                    <RectangleVertical size={28} color="#FFD700" fill={popupCartoesAmarelos >= 1 ? "#FFD700" : "transparent"} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setPopupCartoesAmarelos((v) => (v >= 2 ? 1 : 2))}>
                    <RectangleVertical size={28} color="#FFD700" fill={popupCartoesAmarelos >= 2 ? "#FFD700" : "transparent"} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Cartão vermelho */}
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
                <Text style={{ color: "#EDEDED", fontSize: 14 }}>Cartão vermelho</Text>
                <TouchableOpacity onPress={() => setPopupCartaoVermelho((v) => !v)}>
                  <View style={{
                    width: 24, height: 24, borderRadius: 6, borderWidth: 2,
                    borderColor: popupCartaoVermelho ? "#FF3B30" : "#888888",
                    backgroundColor: popupCartaoVermelho ? "#FF3B30" : "transparent",
                    alignItems: "center", justifyContent: "center",
                  }}>
                    {popupCartaoVermelho && <MaterialCommunityIcons name="check" size={16} color="#FFFFFF" />}
                  </View>
                </TouchableOpacity>
              </View>

              <View style={{ height: 8 }} />
            </ScrollView>

            {/* Footer */}
            <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: "#3A3A3A" }}>
              <TouchableOpacity onPress={() => setStatsPopupId(null)} style={{ flex: 1, paddingVertical: 16, alignItems: "center" }}>
                <Text style={{ color: "#25C552", fontSize: 15, fontWeight: "600" }}>Cancelar</Text>
              </TouchableOpacity>
              <View style={{ width: 1, backgroundColor: "#3A3A3A" }} />
              <TouchableOpacity onPress={confirmarStats} style={{ flex: 1, paddingVertical: 16, alignItems: "center" }}>
                <Text style={{ color: "#25C552", fontSize: 15, fontWeight: "600" }}>Confirmar</Text>
              </TouchableOpacity>
            </View>

          </View>
        </View>
      </Modal>

      {/* POPUP CONFIRMAR PARTIDA */}
      <Modal visible={confirmarPopupVisivel} transparent animationType="fade" onRequestClose={() => setConfirmarPopupVisivel(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#2A2A2A", borderRadius: 16, borderWidth: 1, borderColor: "#3A3A3A", padding: 24, width: "100%", maxWidth: 360, alignItems: "center" }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "#1A3A2A", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
              <MaterialCommunityIcons name="check-circle-outline" size={32} color="#25C552" />
            </View>
            <Text style={{ color: "#EDEDED", fontSize: 17, fontWeight: "bold", textAlign: "center", marginBottom: 10 }}>
              Confirmar partida?
            </Text>
            <Text style={{ color: "#AAAAAA", fontSize: 14, textAlign: "center", lineHeight: 20 }}>
              Os dados da partida serão registrados. Esta ação não pode ser desfeita.
            </Text>
            <View style={{ height: 1, backgroundColor: "#3A3A3A", width: "100%", marginTop: 24 }} />
            <View style={{ flexDirection: "row", width: "100%" }}>
              <TouchableOpacity onPress={() => setConfirmarPopupVisivel(false)} style={{ flex: 1, paddingVertical: 14, alignItems: "center" }}>
                <Text style={{ color: "#25C552", fontSize: 15, fontWeight: "600" }}>Cancelar</Text>
              </TouchableOpacity>
              <View style={{ width: 1, backgroundColor: "#3A3A3A" }} />
              <TouchableOpacity
                onPress={confirmarPartida}
                style={{ flex: 1, paddingVertical: 14, alignItems: "center" }}
              >
                <Text style={{ color: "#25C552", fontSize: 15, fontWeight: "600" }}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* POPUP NÃO OCORREU */}
      <Modal visible={naoOcorreuPopupVisivel} transparent animationType="fade" onRequestClose={() => setNaoOcorreuPopupVisivel(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#2A2A2A", borderRadius: 16, borderWidth: 1, borderColor: "#3A3A3A", padding: 24, width: "100%", maxWidth: 360, alignItems: "center" }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "#3A1A1A", alignItems: "center", justifyContent: "center", marginBottom: 16 }}>
              <MaterialCommunityIcons name="close-circle-outline" size={32} color="#FF3B30" />
            </View>
            <Text style={{ color: "#EDEDED", fontSize: 17, fontWeight: "bold", textAlign: "center", marginBottom: 10 }}>
              Partida não ocorreu?
            </Text>
            <Text style={{ color: "#AAAAAA", fontSize: 14, textAlign: "center", lineHeight: 20 }}>
              A partida será marcada como não realizada. Esta ação não pode ser desfeita.
            </Text>
            <View style={{ height: 1, backgroundColor: "#3A3A3A", width: "100%", marginTop: 24 }} />
            <View style={{ flexDirection: "row", width: "100%" }}>
              <TouchableOpacity onPress={() => setNaoOcorreuPopupVisivel(false)} style={{ flex: 1, paddingVertical: 14, alignItems: "center" }}>
                <Text style={{ color: "#25C552", fontSize: 15, fontWeight: "600" }}>Cancelar</Text>
              </TouchableOpacity>
              <View style={{ width: 1, backgroundColor: "#3A3A3A" }} />
              <TouchableOpacity
                onPress={naoOcorreu}
                style={{ flex: 1, paddingVertical: 14, alignItems: "center" }}
              >
                <Text style={{ color: "#FF3B30", fontSize: 15, fontWeight: "600" }}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL IA */}
      <Modal visible={iaModalVisivel} transparent animationType="fade" onRequestClose={() => { if (!carregandoIA) setIaModalVisivel(false); }}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#2A2A2A", borderRadius: 14, overflow: "hidden", maxHeight: "85%" }}>
            <View style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
              <Text style={{ color: "#EDEDED", fontSize: 16, fontWeight: "bold", marginBottom: 6 }}>Eventos detectados</Text>
              {!carregandoIA && transcricaoIA ? (
                <Text style={{ color: "#AAAAAA", fontSize: 13, fontStyle: "italic" }}>{transcricaoIA}</Text>
              ) : null}
            </View>
            {carregandoIA ? (
              <View style={{ paddingHorizontal: 24, marginVertical: 32 }}>
                <View style={{ width: "100%", height: 36, justifyContent: "center" }}>
                  {/* trilha fina — overflow hidden para bordas limpas */}
                  <View style={{
                    position: "absolute", left: 0, right: 0,
                    height: 14, backgroundColor: "#2a2a2a", borderRadius: 7, overflow: "hidden",
                  }}>
                    <Animated.View style={{
                      height: "100%",
                      backgroundColor: "#16a34a",
                      borderRadius: 7,
                      width: bolaRef.interpolate({
                        inputRange: [0, 1],
                        outputRange: ["5%", "90%"],
                      }),
                    }} />
                  </View>
                  {/* bola posicionada acima da trilha, fora do clipping */}
                  <Animated.View style={{
                    position: "absolute",
                    right: bolaRef.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["95%", "10%"],
                    }),
                  }}>
                    <Animated.Text style={{
                      fontSize: 28,
                      transform: [{
                        rotate: rodarBolaRef.interpolate({
                          inputRange: [0, 1],
                          outputRange: ["0deg", "360deg"],
                        }),
                      }],
                    }}>⚽</Animated.Text>
                  </Animated.View>
                </View>
                <Text style={{ color: "#aaa", fontStyle: "italic", textAlign: "center", marginTop: 16, fontSize: 14 }}>{mensagemIA}</Text>
              </View>
            ) : (
              <>
                {placarIA && (
                  <View style={{ paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
                    <Text style={{ color: "#AAAAAA", fontSize: 12, fontWeight: "600", marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.8 }}>Placar detectado</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16 }}>
                      <View style={{ alignItems: "center", flex: 1 }}>
                        <Text style={{ color: "#AAAAAA", fontSize: 11 }} numberOfLines={1}>{nomeMeuTime}</Text>
                        <Text style={{ color: "#25C552", fontSize: 32, fontWeight: "bold" }}>
                          {placarIA.meuTime ?? "?"}
                        </Text>
                      </View>
                      <Text style={{ color: "#AAAAAA", fontSize: 18, fontWeight: "bold" }}>x</Text>
                      <View style={{ alignItems: "center", flex: 1 }}>
                        <Text style={{ color: "#AAAAAA", fontSize: 11 }} numberOfLines={1}>{nomeAdversario}</Text>
                        <Text style={{ color: "#25C552", fontSize: 32, fontWeight: "bold" }}>
                          {placarIA.adversario ?? "?"}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
                <ScrollView style={{ paddingHorizontal: 20 }} showsVerticalScrollIndicator={false}>
                  {eventosIA.length === 0 ? (
                    <Text style={{ color: "#666666", fontSize: 14, textAlign: "center", paddingVertical: 24 }}>
                      Nenhum evento detectado.
                    </Text>
                  ) : (
                    eventosIA.map((evento, index) => (
                      <View key={index} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
                        <View style={{ flex: 1, gap: 4 }}>
                          <Text style={{ color: "#EDEDED", fontSize: 14, fontWeight: "600" }}>{labelEvento(evento.tipo)}</Text>
                          {evento.NM_jogador_principal ? (
                            <Text style={{ color: "#AAAAAA", fontSize: 13 }}>
                              {evento.NM_jogador_principal} {evento.sobrenome_principal ?? ""}
                            </Text>
                          ) : null}
                          {evento.NM_jogador_secundario ? (
                            <Text style={{ color: "#AAAAAA", fontSize: 13 }}>
                              Assistência: {evento.NM_jogador_secundario} {evento.sobrenome_secundario ?? ""}
                            </Text>
                          ) : null}
                          {evento.minuto != null ? (
                            <Text style={{ color: "#666666", fontSize: 12 }}>{evento.minuto}'</Text>
                          ) : null}
                        </View>
                        <TouchableOpacity
                          onPress={() => setEventosIA((prev) => prev.filter((_, i) => i !== index))}
                          style={{ padding: 8 }}
                        >
                          <Text style={{ color: "#FF3B30", fontSize: 20, fontWeight: "bold" }}>×</Text>
                        </TouchableOpacity>
                      </View>
                    ))
                  )}
                  <View style={{ height: 8 }} />
                </ScrollView>
                <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: "#3A3A3A" }}>
                  <TouchableOpacity onPress={() => setIaModalVisivel(false)} style={{ flex: 1, paddingVertical: 16, alignItems: "center" }}>
                    <Text style={{ color: "#25C552", fontSize: 15, fontWeight: "600" }}>Cancelar</Text>
                  </TouchableOpacity>
                  <View style={{ width: 1, backgroundColor: "#3A3A3A" }} />
                  <TouchableOpacity onPress={() => aplicarEventosIA(eventosIA)} style={{ flex: 1, paddingVertical: 16, alignItems: "center" }}>
                    <Text style={{ color: "#25C552", fontSize: 15, fontWeight: "600" }}>Aplicar</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function labelEvento(tipo: string): string {
  switch (tipo) {
    case "gol": return "⚽ Gol";
    case "defesa": return "🧤 Defesa";
    case "cartao_amarelo": return "🟨 Cartão Amarelo";
    case "cartao_vermelho": return "🟥 Cartão Vermelho";
    case "assistencia": return "👟 Assistência";
    case "substituicao": return "🔄 Substituição";
    default: return tipo;
  }
}

function StatStepper({ label, value, onDecrement, onIncrement }: {
  label: string;
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#3A3A3A" }}>
      <Text style={{ color: "#EDEDED", fontSize: 14 }}>{label}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <TouchableOpacity onPress={onDecrement} style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: "#444444", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#EDEDED", fontSize: 20, lineHeight: 22 }}>−</Text>
        </TouchableOpacity>
        <Text style={{ color: "#EDEDED", fontSize: 16, fontWeight: "600", minWidth: 24, textAlign: "center" }}>{value}</Text>
        <TouchableOpacity onPress={onIncrement} style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: "#444444", alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: "#25C552", fontSize: 20, lineHeight: 22 }}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
