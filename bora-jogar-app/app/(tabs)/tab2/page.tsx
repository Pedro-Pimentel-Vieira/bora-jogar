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
import { SlidersHorizontal } from "lucide-react-native";
import Header from "@/components/header";
import SearchInput from "@/components/searchInput";
import CardTime from "@/components/cardTime";
import { useTeam } from "@/context/teamContext";
import { useAuth } from "@/context/authContext";
import api from "@/services/axios";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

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

  const [favoritos, setFavoritos] = useState<number[]>([]);
  const [busca, setBusca] = useState("");
  const [times, setTimes] = useState<Time[]>([]);
  const [loadingTimes, setLoadingTimes] = useState(false);
  const [salvandoFavorito, setSalvandoFavorito] = useState<number | null>(null);
  const [recentes, setRecentes] = useState<Time[]>([]);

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

  async function handleAbrirTime(time: Time) {
    if (!user?.ID_usuario) return;

    await salvarTimeRecente(time, user.ID_usuario);

    setRecentes((prev) => {
      const semDuplicado = prev.filter((item) => item.ID_time !== time.ID_time);
      return [time, ...semDuplicado].slice(0, 5);
    });

    // depois botar um router.push aqui para levar a tela do time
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
              <SlidersHorizontal size={24} color="#25C552" />
            </TouchableOpacity>
          }
        />

        <SearchInput value={busca} onChangeText={setBusca} />

        {loadingTimes ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#25C552" />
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
    </SafeAreaView>
  );
}
