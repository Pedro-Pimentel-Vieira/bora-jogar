import React, { useEffect, useState } from "react";
import {
  View,
  ScrollView,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { MaterialIcons, MaterialCommunityIcons } from "@expo/vector-icons";
import { FontAwesome } from "@expo/vector-icons";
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
  cartoes: { tipo: string; tempo: string | null }[];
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
}

export default function RegistrarPartida() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { team } = useTeam();
  const [carregando, setCarregando] = useState(true);
  const [jogadores, setJogadores] = useState<Jogador[]>([]);
  const [jogadorPopup, setJogadorPopup] = useState<Jogador | null>(null);
  const [conviteInfo, setConviteInfo] = useState<ConviteInfo | null>(null);
  const [golsMeuTime, setGolsMeuTime] = useState("");
  const [golsAdversario, setGolsAdversario] = useState("");
  const [jogouIds, setJogouIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!team || !id) return;

    // Tenta encontrar o convite em convitesRegistrar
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
      });
    } else {
      // Fallback: tenta em convitesPendentes (tem dados mais completos)
      const fromPendentes = team.convitesPendentes?.find(
        (c) => String(c.ID_convite) === String(id)
      );

      if (fromPendentes) {
        const adversario =
          fromPendentes.ID_time_enviou === team.ID_time
            ? fromPendentes.time_recebeu
            : fromPendentes.time_enviou;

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
        });
      }
    }

    // Busca os jogadores do meu time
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
          finalizacoes: 0,
          cartoes: [],
        }));
        setJogadores(lista);
        setJogouIds(new Set(lista.map((j) => j.ID_jogador)));
      })
      .catch(() => setJogadores([]))
      .finally(() => setCarregando(false));
  }, [team, id]);

  function toggleJogou(id: number) {
    setJogouIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function formatarData(iso: string | null | undefined): string {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleDateString("pt-BR", { timeZone: "UTC" });
  }

  function formatarHora(iso: string | null | undefined): string {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
  }

  const nomeMeuTime = team?.NM_time ?? "—";
  const fotoMeuTime = team?.anexo?.public_url ?? null;
  const nomeAdversario = conviteInfo?.adversarioNome ?? "—";
  const fotoAdversario = conviteInfo?.adversarioFoto ?? null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <Header
        titulo="Registrar partida"
        mostrarVoltar
        onPressVoltar={() => router.back()}
      />

      {carregando ? (
        <ActivityIndicator color="#25C552" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* PLACAR */}
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            marginTop: 24,
            marginBottom: 24,
            gap: 12,
          }}>
            <View style={{ alignItems: "center", flex: 1 }}>
              <Text style={{ color: "#AAAAAA", fontSize: 11, marginBottom: 4 }} numberOfLines={1}>
                {nomeMeuTime}
              </Text>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {fotoMeuTime ? (
                <Image
                  source={{ uri: fotoMeuTime }}
                  style={{ width: 36, height: 36, borderRadius: 18 }}
                />
              ) : (
                <View style={{
                  width: 36, height: 36, borderRadius: 18,
                  backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center",
                }}>
                  <FontAwesome name="shield" size={18} color="#EDEDED" />
                </View>
              )}

              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <TextInput
                  value={golsMeuTime}
                  onChangeText={(v) => setGolsMeuTime(v.replace(/\D/g, "").slice(0, 2))}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="—"
                  placeholderTextColor="#888888"
                  style={{
                    width: 40,
                    height: 40,
                    backgroundColor: "#444444",
                    borderRadius: 8,
                    color: "#EDEDED",
                    fontSize: 20,
                    fontWeight: "bold",
                    textAlign: "center",
                  }}
                />
                <Text style={{ color: "#EDEDED", fontSize: 18, fontWeight: "bold" }}>x</Text>
                <TextInput
                  value={golsAdversario}
                  onChangeText={(v) => setGolsAdversario(v.replace(/\D/g, "").slice(0, 2))}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="—"
                  placeholderTextColor="#888888"
                  style={{
                    width: 40,
                    height: 40,
                    backgroundColor: "#444444",
                    borderRadius: 8,
                    color: "#EDEDED",
                    fontSize: 20,
                    fontWeight: "bold",
                    textAlign: "center",
                  }}
                />
              </View>

              {fotoAdversario ? (
                <Image
                  source={{ uri: fotoAdversario }}
                  style={{ width: 36, height: 36, borderRadius: 18 }}
                />
              ) : (
                <View style={{
                  width: 36, height: 36, borderRadius: 18,
                  backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center",
                }}>
                  <FontAwesome name="shield" size={18} color="#EDEDED" />
                </View>
              )}
            </View>

            <View style={{ alignItems: "center", flex: 1 }}>
              <Text style={{ color: "#AAAAAA", fontSize: 11, marginBottom: 4 }} numberOfLines={1}>
                {nomeAdversario}
              </Text>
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
              <Text style={{ color: "#EDEDED", fontSize: 15, marginTop: 2, marginLeft: 26 }}>
                {item.valor}
              </Text>
            </View>
          ))}

          {/* JOGADORES */}
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 8,
            marginBottom: 12,
          }}>
            <Text style={{ color: "#EDEDED", fontSize: 16, fontWeight: "bold" }}>
              Jogadores
            </Text>
            <Text style={{ color: "#AAAAAA", fontSize: 13 }}>Jogou</Text>
          </View>

          {jogadores.length === 0 ? (
            <Text style={{ color: "#AAAAAA", fontSize: 14, marginBottom: 16 }}>
              Nenhum jogador registrado.
            </Text>
          ) : (
            jogadores.map((jogador) => {
              const jogou = jogouIds.has(jogador.ID_jogador);
              return (
                <TouchableOpacity
                  key={jogador.ID_jogador}
                  onPress={() => toggleJogou(jogador.ID_jogador)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: "#444444",
                    gap: 12,
                  }}
                >
                  {jogador.foto ? (
                    <Image
                      source={{ uri: jogador.foto }}
                      style={{ width: 44, height: 44, borderRadius: 22 }}
                    />
                  ) : (
                    <View style={{
                      width: 44, height: 44, borderRadius: 22,
                      backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center",
                    }}>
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
                  <View style={{
                    width: 24,
                    height: 24,
                    borderRadius: 6,
                    borderWidth: 2,
                    borderColor: jogou ? "#25C552" : "#888888",
                    backgroundColor: jogou ? "#25C552" : "transparent",
                    alignItems: "center",
                    justifyContent: "center",
                  }}>
                    {jogou && (
                      <MaterialCommunityIcons name="check" size={16} color="#FFFFFF" />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}

          <TouchableOpacity
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              marginTop: 12,
              marginBottom: 4,
              paddingVertical: 12,
              borderWidth: 1,
              borderColor: "#444444",
              borderRadius: 8,
              gap: 8,
            }}
          >
            <MaterialCommunityIcons name="account-plus-outline" size={20} color="#25C552" />
            <Text style={{ color: "#25C552", fontSize: 14, fontWeight: "600" }}>
              Adicionar convidado
            </Text>
          </TouchableOpacity>

          {/* ESTATÍSTICAS DO JOGO */}
          <Text style={{
            color: "#EDEDED", fontSize: 16, fontWeight: "bold",
            marginTop: 32, marginBottom: 12,
          }}>
            Estatísticas do jogo
          </Text>

          {[
            { icone: "soccer", rotulo: "Gols marcados", valor: 0 },
            { icone: "shield-off-outline", rotulo: "Gols sofridos", valor: 0 },
            { icone: "account-arrow-right-outline", rotulo: "Assistências", valor: 0 },
            { icone: "shield-check-outline", rotulo: "Defesas", valor: 0 },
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
        gols={0}
        assistencias={0}
        finalizacoes={jogadorPopup?.finalizacoes ?? 0}
      />
    </SafeAreaView>
  );
}
