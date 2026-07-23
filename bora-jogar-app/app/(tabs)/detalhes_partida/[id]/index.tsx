import React, { useEffect, useState } from "react";
import {
  View,
  ScrollView,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { SportShoe, RectangleVertical } from "lucide-react-native";
import { MaterialIcons, MaterialCommunityIcons } from "@expo/vector-icons";
import { FontAwesome } from "@expo/vector-icons";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import Header from "@/components/header";
import PopupJogador from "@/components/popupJogador";

interface Jogador {
  ID_jogador: number;
  NM_jogador: string;
  sobrenome: string;
  posicao: string | null;
  foto: string | null;
  finalizacoes: number;
  defesas: number;
  cartoes: { tipo: string; tempo: string | null }[];
}

interface JogadorGol {
  ID_jogador: number;
  NM_jogador: string;
  sobrenome: string;
  foto: string | null;
}

interface Gol {
  ID_gol: number;
  tipo: string;
  goleador: JogadorGol;
  assistente: JogadorGol | null;
}

interface EstatisticasTime {
  gols: number;
  gols_sofridos: number;
  assistencias: number;
  defesas: number;
}

interface TimeDetalhes {
  ID_time: number;
  NM_time: string;
  foto: string | null;
  jogadores: Jogador[];
  estatisticas: EstatisticasTime;
}

interface DetalhesPartida {
  ID_partida: number;
  resultado: string;
  gols_time_um: number;
  gols_time_dois: number;
  ID_vencedor: number | null;
  ID_perdedor: number | null;
  DT_partida: string | null;
  local: string | null;
  modalidade: string | null;
  gols: Gol[];
  time_um: TimeDetalhes;
  time_dois: TimeDetalhes;
}

export default function DetalhesPartida() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team } = useTeam();
  const [partida, setPartida] = useState<DetalhesPartida | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [abaSelecionada, setAbaSelecionada] = useState<"adversario" | "meuTime">("meuTime");
  const [jogadorPopup, setJogadorPopup] = useState<Jogador | null>(null);

  useEffect(() => {
    if (!id) return;
    setCarregando(true);
    api
      .get(`/partida/${id}`)
      .then((res) => { setPartida(res.data as any); setCarregando(false); })
      .catch((err) => { console.error("Erro ao buscar detalhes da partida:", err); setCarregando(false); });
  }, [id]);

  const meuTime = partida
    ? partida.time_um.ID_time === team?.ID_time
      ? partida.time_um
      : partida.time_dois
    : null;

  const adversario = partida
    ? partida.time_um.ID_time === team?.ID_time
      ? partida.time_dois
      : partida.time_um
    : null;

  const timeSelecionado = abaSelecionada === "adversario" ? adversario : meuTime;

  const golsPorJogador: Record<number, number> = {};
  const assistenteIds = new Set<number>();
  if (partida?.gols) {
    for (const gol of partida.gols) {
      if (gol.goleador) {
        golsPorJogador[gol.goleador.ID_jogador] = (golsPorJogador[gol.goleador.ID_jogador] ?? 0) + 1;
      }
      if (gol.assistente) assistenteIds.add(gol.assistente.ID_jogador);
    }
  }

  function formatarData(iso: string | null): string {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleDateString("pt-BR", { timeZone: "UTC" });
  }

  function formatarHora(iso: string | null): string {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <Header
        titulo="Detalhes da partida"
        mostrarVoltar
        onPressVoltar={() => router.back()}
      />

      {carregando ? (
        <ActivityIndicator color="#25C552" style={{ marginTop: 40 }} />
      ) : !partida ? (
        <Text style={{ color: "#AAAAAA", textAlign: "center", marginTop: 40 }}>
          Partida não encontrada.
        </Text>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          {/* ABAS */}
          <View style={{
            flexDirection: "row",
            backgroundColor: "#444444",
            borderRadius: 8,
            marginTop: 16,
            marginBottom: 20,
            padding: 4,
          }}>
            {(["meuTime", "adversario"] as const).map((aba) => (
              <TouchableOpacity
                key={aba}
                onPress={() => setAbaSelecionada(aba)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 6,
                  alignItems: "center",
                  backgroundColor: abaSelecionada === aba ? "#25C552" : "transparent",
                }}
              >
                <Text style={{
                  color: "#FFFFFF",
                  fontWeight: abaSelecionada === aba ? "700" : "400",
                  fontSize: 14,
                }}>
                  {aba === "adversario" ? "Time adversário" : "Seu time"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* PLACAR */}
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 24,
            gap: 12,
          }}>
            <View style={{ alignItems: "center", flex: 1 }}>
              <Text style={{ color: "#AAAAAA", fontSize: 11, marginBottom: 4 }} numberOfLines={1}>
                {meuTime?.NM_time ?? "—"}
              </Text>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {meuTime?.foto ? (
                <Image source={{ uri: meuTime.foto }}
                  style={{ width: 36, height: 36, borderRadius: 18 }} />
              ) : (
                <View style={{ width: 36, height: 36, borderRadius: 18,
                  backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center" }}>
                  <FontAwesome name="shield" size={18} color="#EDEDED" />
                </View>
              )}

              <Text style={{ color: "#EDEDED", fontSize: 18, fontWeight: "bold" }}>
                {partida.time_um.ID_time === team?.ID_time
                  ? `${partida.gols_time_um} x ${partida.gols_time_dois}`
                  : `${partida.gols_time_dois} x ${partida.gols_time_um}`}
              </Text>

              {adversario?.foto ? (
                <Image source={{ uri: adversario.foto }}
                  style={{ width: 36, height: 36, borderRadius: 18 }} />
              ) : (
                <View style={{ width: 36, height: 36, borderRadius: 18,
                  backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center" }}>
                  <FontAwesome name="shield" size={18} color="#EDEDED" />
                </View>
              )}
            </View>

            <View style={{ alignItems: "center", flex: 1 }}>
              <Text style={{ color: "#AAAAAA", fontSize: 11, marginBottom: 4 }} numberOfLines={1}>
                {adversario?.NM_time ?? "—"}
              </Text>
            </View>
          </View>

          {/* INFOS DA PARTIDA */}
          {[
            { icone: "calendar-today", rotulo: "Data", valor: formatarData(partida.DT_partida) },
            { icone: "schedule", rotulo: "Horário", valor: formatarHora(partida.DT_partida) },
            { icone: "location-on", rotulo: "Local", valor: partida.local ?? "—" },
            { icone: "sports-soccer", rotulo: "Modalidade", valor: partida.modalidade ?? "—" },
          ].map((item) => (
            <View key={item.rotulo} style={{ marginBottom: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <MaterialIcons name={item.icone as any} size={18} color="#25C552" />
                <Text style={{ color: "#AAAAAA", fontSize: 13 }}>{item.rotulo}</Text>
              </View>
              <Text style={{ color: "#EDEDED", fontSize: 15, marginTop: 2, marginLeft: 26 }}>
                {item.valor}
              </Text>
            </View>
          ))}

          {/* JOGADORES */}
          <Text style={{
            color: "#EDEDED", fontSize: 16, fontWeight: "bold",
            marginTop: 8, marginBottom: 12,
          }}>
            Jogadores
          </Text>

          {timeSelecionado?.jogadores.length === 0 ? (
            <Text style={{ color: "#AAAAAA", fontSize: 14, marginBottom: 16 }}>
              Nenhum jogador registrado.
            </Text>
          ) : (
            timeSelecionado?.jogadores.map((jogador) => (
              <TouchableOpacity key={jogador.ID_jogador} onPress={() => setJogadorPopup(jogador)} style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: "#444444",
                gap: 12,
              }}>
                {jogador.foto ? (
                  <Image source={{ uri: jogador.foto }}
                    style={{ width: 44, height: 44, borderRadius: 22 }} />
                ) : (
                  <View style={{ width: 44, height: 44, borderRadius: 22,
                    backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center" }}>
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
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  {(golsPorJogador[jogador.ID_jogador] ?? 0) > 0 && (
                    <View style={{ position: "relative" }}>
                      <FontAwesome6 name="futbol" size={20} color="#25C552" />
                      {golsPorJogador[jogador.ID_jogador] > 1 && (
                        <View style={{
                          position: "absolute",
                          top: -6,
                          right: -6,
                          backgroundColor: "#25C552",
                          borderRadius: 8,
                          minWidth: 16,
                          height: 16,
                          alignItems: "center",
                          justifyContent: "center",
                          paddingHorizontal: 2,
                        }}>
                          <Text style={{ color: "#FFFFFF", fontSize: 10, fontWeight: "bold" }}>
                            {golsPorJogador[jogador.ID_jogador]}
                          </Text>
                        </View>
                      )}
                    </View>
                  )}
                  {assistenteIds.has(jogador.ID_jogador) && (
                    <SportShoe size={20} color="#25C552" />
                  )}
                  {jogador.cartoes.some((c) => c.tipo === "AMARELO") && (
                    <RectangleVertical size={20} color="#FFD700" fill="#FFD700" />
                  )}
                  {jogador.cartoes.some((c) => c.tipo === "VERMELHO") && (
                    <RectangleVertical size={20} color="#FF3B30" fill="#FF3B30" />
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}

          {/* ESTATÍSTICAS DO JOGO */}
          <Text style={{
            color: "#EDEDED", fontSize: 16, fontWeight: "bold",
            marginTop: 32, marginBottom: 12,
          }}>
            Estatísticas do jogo
          </Text>

          {[
            { icone: "soccer", rotulo: "Gols marcados", valor: timeSelecionado?.ID_time === partida.time_um.ID_time ? partida.gols_time_um : partida.gols_time_dois },
            { icone: "shield-off-outline", rotulo: "Gols sofridos", valor: timeSelecionado?.ID_time === partida.time_um.ID_time ? partida.gols_time_dois : partida.gols_time_um },
            { icone: "account-arrow-right-outline", rotulo: "Assistências", valor: timeSelecionado?.estatisticas.assistencias ?? 0 },
            { icone: "shield-check-outline", rotulo: "Defesas", valor: timeSelecionado?.estatisticas.defesas ?? 0 },
          ].map((item) => (
            <View key={item.rotulo} style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: "#444444",
            }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <MaterialCommunityIcons name={item.icone as any} size={20} color="#25C552" />
                <Text style={{ color: "#EDEDED", fontSize: 14 }}>{item.rotulo}</Text>
              </View>
              <Text style={{ color: "#EDEDED", fontSize: 14, fontWeight: "600" }}>
                {String(item.valor).padStart(2, "0")}
              </Text>
            </View>
          ))}

        </ScrollView>
      )}

      <PopupJogador
        isVisible={jogadorPopup !== null}
        onClose={() => setJogadorPopup(null)}
        jogador={jogadorPopup}
        gols={jogadorPopup ? (golsPorJogador[jogadorPopup.ID_jogador] ?? 0) : 0}
        assistencias={jogadorPopup && assistenteIds.has(jogadorPopup.ID_jogador) ? 1 : 0}
        defesas={jogadorPopup?.defesas ?? 0}
        finalizacoes={jogadorPopup?.finalizacoes ?? 0}
      />
    </SafeAreaView>
  );
}
