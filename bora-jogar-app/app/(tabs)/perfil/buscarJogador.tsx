import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { useTeam } from "@/context/teamContext";
import { useAuth } from "@/context/authContext";
import api from "@/services/axios";
import Header from "@/components/header";
import SearchInput from "@/components/searchInput";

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

function normalizarTexto(v: string) {
  return v
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

const ROTA_PERFIL = "/(tabs)/perfil/page" as const;

export default function BuscarJogadorPerfil() {
  const { team, fetchTeamResumo } = useTeam();
  const { user } = useAuth();

  const [busca, setBusca] = useState("");
  const [jogadores, setJogadores] = useState<Jogador[]>([]);
  const [loading, setLoading] = useState(true);
  const [adicionando, setAdicionando] = useState(false);

  useEffect(() => {
    let ativo = true;
    async function buscar() {
      setLoading(true);
      try {
        const res = await api.get<JogadorAPI[]>("/jogador");
        if (!ativo) return;
        const lista: Jogador[] = (res.data ?? []).map((j) => ({
          ID_jogador: j.ID_jogador,
          NM_jogador: j.NM_jogador,
          sobrenome: j.sobrenome,
          posicao: j.posicao ?? null,
          foto: j.foto ?? null,
        }));
        setJogadores(lista);
      } catch {
        if (ativo) setJogadores([]);
      } finally {
        if (ativo) setLoading(false);
      }
    }
    buscar();
    return () => { ativo = false; };
  }, []);

  const jogadoresFiltrados = useMemo(() => {
    if (!busca.trim()) return [];
    const termo = normalizarTexto(busca);
    return jogadores.filter((j) => {
      const nomeCompleto = normalizarTexto(`${j.NM_jogador} ${j.sobrenome}`);
      return nomeCompleto.includes(termo);
    });
  }, [busca, jogadores]);

  async function selecionarJogador(jogador: Jogador) {
    if (!team?.ID_time) {
      Alert.alert("Erro", "Não foi possível identificar o time.");
      return;
    }
    if (adicionando) return;

    try {
      setAdicionando(true);
      await api.post(`/time/${team.ID_time}/jogador/${jogador.ID_jogador}`);

      if (user?.ID_usuario) {
        await fetchTeamResumo(user.ID_usuario);
      }

      const mensagem = `${jogador.NM_jogador} ${jogador.sobrenome} adicionado ao time com sucesso!`;
      if (Platform.OS === "web") {
        window.alert(mensagem);
        router.replace({ pathname: ROTA_PERFIL, params: { refresh: Date.now().toString() } });
      } else {
        Alert.alert("Sucesso", mensagem, [
          {
            text: "OK",
            onPress: () =>
              router.replace({ pathname: ROTA_PERFIL, params: { refresh: Date.now().toString() } }),
          },
        ]);
      }
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ??
        error?.message ??
        "Erro ao adicionar jogador ao time.";
      Alert.alert("Erro", msg);
    } finally {
      setAdicionando(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <Header
        titulo="Adicionar jogador"
        mostrarVoltar
        onPressVoltar={() => router.back()}
      />

      <SearchInput
        value={busca}
        onChangeText={setBusca}
        placeholder="Digite o nome do jogador"
      />

      <TouchableOpacity
        onPress={() => router.push("/(tabs)/perfil/adicionarJogador" as any)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          marginHorizontal: 24,
          marginBottom: 16,
          paddingVertical: 12,
          borderWidth: 1,
          borderColor: "#444444",
          borderRadius: 8,
          gap: 8,
        }}
      >
        <MaterialCommunityIcons name="account-plus-outline" size={20} color="#25C552" />
        <Text style={{ color: "#25C552", fontSize: 14, fontWeight: "600" }}>Novo jogador</Text>
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator color="#25C552" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {busca.trim().length === 0 ? (
            <View style={{ alignItems: "center", marginTop: 60, gap: 12 }}>
              <MaterialCommunityIcons
                name="account-search-outline"
                size={48}
                color="#555555"
              />
              <Text style={{ color: "#888888", fontSize: 15, textAlign: "center" }}>
                Digite o nome do jogador para buscar
              </Text>
            </View>
          ) : jogadoresFiltrados.length === 0 ? (
            <View style={{ alignItems: "center", marginTop: 60, gap: 12 }}>
              <MaterialCommunityIcons
                name="account-off-outline"
                size={48}
                color="#555555"
              />
              <Text style={{ color: "#888888", fontSize: 15, textAlign: "center" }}>
                Nenhum jogador encontrado
              </Text>
            </View>
          ) : (
            jogadoresFiltrados.map((jogador) => (
              <TouchableOpacity
                key={jogador.ID_jogador}
                onPress={() => selecionarJogador(jogador)}
                disabled={adicionando}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: "#444444",
                  gap: 14,
                  opacity: adicionando ? 0.6 : 1,
                }}
              >
                {jogador.foto ? (
                  <Image
                    source={{ uri: jogador.foto }}
                    style={{ width: 46, height: 46, borderRadius: 23 }}
                  />
                ) : (
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 23,
                      backgroundColor: "#4F4F4F",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <FontAwesome name="user" size={22} color="#EDEDED" />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#EDEDED", fontSize: 15, fontWeight: "600" }}>
                    {jogador.NM_jogador} {jogador.sobrenome}
                  </Text>
                  <Text style={{ color: "#AAAAAA", fontSize: 13 }}>
                    {jogador.posicao ?? "Sem posição"}
                  </Text>
                </View>
                <MaterialCommunityIcons
                  name="account-plus-outline"
                  size={22}
                  color="#25C552"
                />
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
