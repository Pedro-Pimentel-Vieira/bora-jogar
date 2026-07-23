import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, Image, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { FontAwesome } from "@expo/vector-icons";
import { Entypo } from "@expo/vector-icons";
import { MapPin } from "lucide-react-native";

import Header from "@/components/header";
import UltimoJogo from "@/components/home/ultimoJogo";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";

interface EstatisticasDetalhadas {
  jogos: number;
  vitorias: number;
  derrotas: number;
  gols_pro: number;
  gols_contra: number;
  jogos_sem_sofrer: number;
  jogos_sem_marcar: number;
  cartoes_vermelhos: number;
  cartoes_amarelos: number;
  n_jogadores: number;
}

const categoriasMap: Record<number, string> = {
  1: "Sub-13",
  2: "Sub-15",
  3: "Sub-17",
  4: "Adulto",
  5: "Infantil",
  6: "Feminino",
  7: "Veterano",
  8: "Juvenil",
};

interface LinhaEstatisticaProps {
  icone?: string;
  iconeComponent?: React.ReactNode;
  rotulo: string;
  valor: string | number;
}

function LinhaEstatistica({ icone, iconeComponent, rotulo, valor }: LinhaEstatisticaProps) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: "#444444",
      }}
    >
      {iconeComponent ? (
        iconeComponent
      ) : (
        <MaterialCommunityIcons name={icone as any} size={20} color="#25C552" />
      )}
      <Text
        style={{
          color: "#EDEDED",
          fontSize: 14,
          marginLeft: 10,
          flex: 1,
        }}
      >
        {rotulo}
      </Text>
      <Text style={{ color: "#EDEDED", fontSize: 14, fontWeight: "600" }}>
        {valor}
      </Text>
    </View>
  );
}

export default function EstatisticasDoTime() {
  const { team } = useTeam();

  const [estatisticas, setEstatisticas] = useState<EstatisticasDetalhadas | null>(null);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (!team?.ID_time) return;
    setCarregando(true);
    api
      .get(`/time/estatisticas/${team.ID_time}`)
      .then((res) => { setEstatisticas(res.data as any); setCarregando(false); })
      .catch((err) => { console.error("Erro ao buscar estatísticas:", err); setCarregando(false); });
  }, [team?.ID_time]);

  const categoriaNome = team?.ID_categoria
    ? (categoriasMap[team.ID_categoria] ?? "—")
    : "—";

  const localizacao =
    team?.cidade && team?.estado
      ? `${team.cidade}, ${team.estado}`
      : team?.cidade ?? team?.estado ?? "Localização não informada";

  const ultimasPartidas = [
    ...(team?.ultimasPartidasCasa ?? []),
    ...(team?.ultimasPartidasFora ?? []),
  ]
    .sort(
      (a, b) =>
        new Date(b.DT_partida).getTime() - new Date(a.DT_partida).getTime()
    )
    .slice(0, 3);

  const est = estatisticas;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <Header titulo="Estatísticas do time" mostrarVoltar />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Identidade do time */}
        <View
          style={{
            alignItems: "center",
            marginTop: 24,
            marginBottom: 24,
          }}
        >
          {team?.anexo?.public_url ? (
            <Image
              source={{ uri: team.anexo.public_url }}
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                borderWidth: 2,
                borderColor: "#25C552",
              }}
              resizeMode="cover"
            />
          ) : (
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                backgroundColor: "#4F4F4F",
                borderWidth: 2,
                borderColor: "#25C552",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FontAwesome name="soccer-ball-o" size={36} color="#EDEDED" />
            </View>
          )}

          <Text
            style={{
              fontSize: 18,
              fontWeight: "bold",
              color: "#EDEDED",
              marginTop: 12,
              textAlign: "center",
            }}
          >
            {team?.NM_time ?? "—"}
          </Text>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginTop: 4,
            }}
          >
            <MapPin size={14} color="#25C552" />
            <Text style={{ fontSize: 13, color: "#AAAAAA", marginLeft: 4 }}>
              {localizacao}
            </Text>
          </View>

          <View
            style={{
              backgroundColor: "#25C552",
              borderRadius: 999,
              paddingHorizontal: 12,
              paddingVertical: 4,
              marginTop: 8,
            }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "600" }}>
              {categoriaNome}
            </Text>
          </View>
        </View>

        {/* Seção: Estatísticas gerais */}
        <Text
          style={{
            fontSize: 16,
            fontWeight: "bold",
            color: "#EDEDED",
            marginBottom: 12,
          }}
        >
          Estatísticas gerais
        </Text>

        {carregando ? (
          <ActivityIndicator color="#25C552" style={{ marginVertical: 32 }} />
        ) : (
          <>
            <LinhaEstatistica icone="shield-outline" rotulo="Partidas" valor={est?.jogos ?? 0} />
            <LinhaEstatistica icone="trophy-outline" rotulo="Vitórias" valor={est?.vitorias ?? 0} />
            <LinhaEstatistica
              icone="equal"
              rotulo="Empates"
              valor={est ? Math.max(0, est.jogos - est.vitorias - est.derrotas) : 0}
            />
            <LinhaEstatistica icone="thumb-down-outline" rotulo="Derrotas" valor={est?.derrotas ?? 0} />
            <LinhaEstatistica
              iconeComponent={<Entypo name="cross" size={20} color="#25C552" />}
              rotulo="Jogos sem marcar gol"
              valor={est?.jogos_sem_marcar ?? 0}
            />
            <LinhaEstatistica icone="soccer" rotulo="Gols marcados" valor={est?.gols_pro ?? 0} />
            <LinhaEstatistica icone="shield-off-outline" rotulo="Jogos sem sofrer gol" valor={est?.jogos_sem_sofrer ?? 0} />
            <LinhaEstatistica
              icone="calculator"
              rotulo="Média de gols feitos"
              valor={est && est.jogos > 0 ? (est.gols_pro / est.jogos).toFixed(1) : "0.0"}
            />
            <LinhaEstatistica icone="soccer" rotulo="Gols sofridos" valor={est?.gols_contra ?? 0} />
            <LinhaEstatistica
              icone="calculator"
              rotulo="Média de gols sofridos"
              valor={est && est.jogos > 0 ? (est.gols_contra / est.jogos).toFixed(1) : "0.0"}
            />
            <LinhaEstatistica
              icone="swap-horizontal"
              rotulo="Saldo de gols"
              valor={est ? est.gols_pro - est.gols_contra : 0}
            />
            <LinhaEstatistica
              icone="account-group-outline"
              rotulo="Média de jogadores por partida"
              valor={est && est.jogos > 0 ? (est.n_jogadores / est.jogos).toFixed(1) : "0.0"}
            />
            <LinhaEstatistica
              icone="cards"
              rotulo="Cartões amarelos e vermelhos"
              valor={est ? est.cartoes_amarelos + est.cartoes_vermelhos : 0}
            />
            <LinhaEstatistica
              icone="account-group-outline"
              rotulo="Total de jogadores"
              valor={team?.totalJogadores ?? 0}
            />
          </>
        )}

        {/* Seção: Estatísticas dos últimos jogos */}
        <Text
          style={{
            fontSize: 16,
            fontWeight: "bold",
            color: "#EDEDED",
            marginTop: 32,
            marginBottom: 12,
          }}
        >
          Estatísticas dos últimos jogos
        </Text>

        {ultimasPartidas.length === 0 ? (
          <Text
            style={{
              color: "#AAAAAA",
              fontSize: 14,
              textAlign: "center",
              marginTop: 16,
            }}
          >
            Nenhuma partida registrada ainda.
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {ultimasPartidas.map((partida) => (
              <UltimoJogo
                key={partida.ID_partida}
                data={partida.DT_partida}
                nomeTime1={partida.time_um.NM_time}
                nomeTime2={partida.time_dois.NM_time}
                fotoTime1={partida.time_um.Anexo?.public_url ?? undefined}
                fotoTime2={partida.time_dois.Anexo?.public_url ?? undefined}
                participantes={0}
                golsTimeUm={partida.gols_time_um}
                golsTimeDois={partida.gols_time_dois}
                ID_partida={partida.ID_partida}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
