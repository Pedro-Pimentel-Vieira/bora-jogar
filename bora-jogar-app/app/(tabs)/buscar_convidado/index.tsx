import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Header from "@/components/header";
import SearchInput from "@/components/searchInput";
import api from "@/services/axios";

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

export default function BuscarConvidado() {
  const { from, matchId } = useLocalSearchParams<{
    from: string;
    matchId: string;
  }>();

  const [busca, setBusca] = useState("");
  const [jogadores, setJogadores] = useState<Jogador[]>([]);
  const [loading, setLoading] = useState(true);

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

  function selecionarJogador(jogador: Jogador) {
    const destino =
      from === "confirmar"
        ? "/(tabs)/confirmar_partida/[id]"
        : "/(tabs)/registrar_partida/[id]";

    router.navigate({
      pathname: destino as any,
      params: {
        id: matchId,
        convidadoId: String(jogador.ID_jogador),
        convidadoNome: jogador.NM_jogador,
        convidadoSobrenome: jogador.sobrenome,
        convidadoPosicao: jogador.posicao ?? "",
        convidadoFoto: jogador.foto ?? "",
      },
    });
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "#333333" }}
      edges={["top"]}
    >
      <Header
        titulo="Adicionar convidado"
        mostrarVoltar
        onPressVoltar={() => router.back()}
      />

      <SearchInput value={busca} onChangeText={setBusca} placeholder="Digite o nome do jogador" />

      <TouchableOpacity
        onPress={() =>
          router.push({
            pathname: "/(tabs)/buscar_convidado/novo_jogador" as any,
            params: { from, matchId },
          })
        }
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
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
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
              <Text
                style={{
                  color: "#888888",
                  fontSize: 15,
                  textAlign: "center",
                }}
              >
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
              <Text
                style={{
                  color: "#888888",
                  fontSize: 15,
                  textAlign: "center",
                }}
              >
                Nenhum jogador encontrado
              </Text>
            </View>
          ) : (
            jogadoresFiltrados.map((jogador) => (
              <TouchableOpacity
                key={jogador.ID_jogador}
                onPress={() => selecionarJogador(jogador)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: "#444444",
                  gap: 14,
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
                  <Text
                    style={{
                      color: "#EDEDED",
                      fontSize: 15,
                      fontWeight: "600",
                    }}
                  >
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
