import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Eye, EyeOff, MapPin, Phone, MoreVertical } from "lucide-react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { FontAwesome } from "@expo/vector-icons";

import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import ImagemEstatistica from "@/components/home/imagemEstatistica";

interface TransacaoResumo {
  saldoAtual: number;
  entradasMes: number;
  saidasMes: number;
}

interface Jogador {
  ID_jogador: number;
  NM_jogador: string;
  sobrenome?: string | null;
  posicao?: string | null;
  foto?: string | null;
}

function formatarMoeda(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarNumero(valor: number) {
  return valor < 10 ? `0${valor}` : String(valor);
}

export default function PainelDoTime() {
  const { team, loading: loadingTeam } = useTeam();

  const [resumo, setResumo] = useState<TransacaoResumo | null>(null);
  const [loadingResumo, setLoadingResumo] = useState(false);
  const [erroResumo, setErroResumo] = useState(false);

  const [jogadores, setJogadores] = useState<Jogador[]>([]);
  const [loadingJogadores, setLoadingJogadores] = useState(false);
  const [erroJogadores, setErroJogadores] = useState(false);

  const [mostrarSaldo, setMostrarSaldo] = useState(true);

  const idTime = team?.ID_time;
  const cidade = team?.cidade ?? null;
  const estado = team?.estado ?? null;
  const localizacao =
    cidade && estado
      ? `${cidade}, ${estado}`
      : (cidade ?? estado ?? null);
  const telefone = team?.telefone ?? null;

  useEffect(() => {
    async function buscarResumo() {
      if (!idTime) return;
      try {
        setLoadingResumo(true);
        setErroResumo(false);
        const response = await api.get<TransacaoResumo>(
          `/transacao/resumo/${idTime}`
        );
        setResumo(response.data);
      } catch (error) {
        console.log("Erro ao buscar resumo financeiro:", error);
        setErroResumo(true);
        setResumo(null);
      } finally {
        setLoadingResumo(false);
      }
    }

    buscarResumo();
  }, [idTime]);

  useEffect(() => {
    async function buscarJogadores() {
      if (!idTime) return;
      try {
        setLoadingJogadores(true);
        setErroJogadores(false);
        const response = await api.get<Jogador[]>(`/time/jogadores/${idTime}`);
        setJogadores(response.data ?? []);
      } catch (error) {
        console.log("Erro ao buscar jogadores:", error);
        setErroJogadores(true);
        setJogadores([]);
      } finally {
        setLoadingJogadores(false);
      }
    }

    buscarJogadores();
  }, [idTime]);

  if (loadingTeam) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#333333",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color="#25C552" />
      </View>
    );
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "#333333" }}
      edges={["top"]}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: "#333333" }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 32,
          paddingBottom: 32,
        }}
        showsVerticalScrollIndicator={false}
      >
          {/* 1. Header */}
          <View className="flex-row items-center justify-between">
            <Text className="text-color-body font-urbanist font-bold text-[26px]">
              Painel do time
            </Text>
            <TouchableOpacity
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => {}}
              accessibilityRole="button"
              accessibilityLabel="Mais opções"
            >
              <MoreVertical color="#EDEDED" size={24} />
            </TouchableOpacity>
          </View>

          {/* 2. Foto e info do time */}
          <View className="items-center" style={{ marginTop: 40, marginBottom: 28 }}>
            {team?.anexo?.public_url ? (
              <Image
                source={{ uri: team.anexo.public_url }}
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: 52,
                  borderWidth: 2,
                  borderColor: "#25C552",
                }}
                resizeMode="cover"
              />
            ) : (
              <View
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: 52,
                  backgroundColor: "#4F4F4F",
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2,
                  borderColor: "#25C552",
                }}
              >
                <FontAwesome name="soccer-ball-o" size={48} color="#EDEDED" />
              </View>
            )}

            <Text className="text-color-body font-urbanist font-bold text-xl mt-4">
              {team?.NM_time ?? "Sem time"}
            </Text>

            <View className="flex-row items-center mt-3 gap-1.5">
              <MapPin size={16} color="#25C552" />
              <Text className="text-gray-3 font-urbanist text-sm">
                {localizacao ?? "Localização não informada"}
              </Text>
            </View>

            <View className="flex-row items-center mt-1.5 gap-1.5">
              <Phone size={16} color="#25C552" />
              <Text className="text-gray-3 font-urbanist text-sm">
                {telefone ?? "Telefone não informado"}
              </Text>
            </View>
          </View>

          {/* 3. Card de Saldo Atual */}
          <View
            className="rounded-2xl mb-8 overflow-hidden"
            style={{
              borderWidth: 1,
              borderColor: "#2D7D41",
              backgroundColor: "#2F3133",
            }}
          >
            <View className="bg-brand-primary px-5 py-5">
              <View className="flex-row items-center justify-between">
                <Text className="text-color-body font-urbanist font-bold text-base">
                  Saldo atual
                </Text>
                <TouchableOpacity
                  onPress={() => setMostrarSaldo((prev) => !prev)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityRole="button"
                  accessibilityLabel={
                    mostrarSaldo ? "Ocultar saldo" : "Mostrar saldo"
                  }
                >
                  {mostrarSaldo ? (
                    <Eye size={20} color="#EDEDED" />
                  ) : (
                    <EyeOff size={20} color="#EDEDED" />
                  )}
                </TouchableOpacity>
              </View>

              {loadingResumo ? (
                <View className="py-4">
                  <ActivityIndicator size="small" color="#EDEDED" />
                </View>
              ) : erroResumo ? (
                <Text className="text-color-body font-urbanist text-sm mt-3">
                  Não foi possível carregar o saldo.
                </Text>
              ) : (
                <Text className="text-color-body font-urbanist font-bold text-3xl mt-2">
                  {mostrarSaldo
                    ? formatarMoeda(resumo?.saldoAtual ?? 0)
                    : "R$ ••••••"}
                </Text>
              )}
            </View>

            {!loadingResumo && !erroResumo && (
              <View className="px-4 py-3 gap-1.5" style={{ backgroundColor: "#343638" }}>
                <View className="flex-row items-center justify-between">
                  <Text
                    className="font-urbanist text-sm"
                    style={{ color: "#EC6A5F" }}
                  >
                    Saídas do mês
                  </Text>
                  <Text
                    className="font-urbanist font-semibold text-sm"
                    style={{ color: "#EC6A5F" }}
                  >
                    {mostrarSaldo
                      ? `R$ - ${(resumo?.saidasMes ?? 0).toLocaleString(
                          "pt-BR",
                          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                        )}`
                      : "R$ ••••"}
                  </Text>
                </View>

                <View className="flex-row items-center justify-between">
                  <Text
                    className="font-urbanist text-sm"
                    style={{ color: "#58C664" }}
                  >
                    Entradas do mês
                  </Text>
                  <Text
                    className="font-urbanist font-semibold text-sm"
                    style={{ color: "#58C664" }}
                  >
                    {mostrarSaldo
                      ? `R$ + ${(resumo?.entradasMes ?? 0).toLocaleString(
                          "pt-BR",
                          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                        )}`
                      : "R$ ••••"}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* 4. Seção Estatísticas */}
          <View className="mb-8">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-color-body font-urbanist font-bold text-xl">
                Estatísticas
              </Text>
              <TouchableOpacity
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                onPress={() => {}}
                accessibilityRole="button"
              >
                <Text className="text-brand-primary font-urbanist text-sm underline">
                  Ver todos
                </Text>
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center gap-3">
              <View className="flex-1 items-center justify-center">
                <ImagemEstatistica />
              </View>

              <View
                className="flex-row flex-wrap justify-between"
                style={{ width: 200, rowGap: 12 }}
              >
                <CardEstatistica
                  titulo="Partidas"
                  valor={formatarNumero(team?.estatisticas?.totalPartidas ?? 0)}
                />
                <CardEstatistica
                  titulo="Gols"
                  valor={formatarNumero(team?.estatisticas?.totalGols ?? 0)}
                />
                <CardEstatistica
                  titulo="Vitórias"
                  valor={formatarNumero(team?.estatisticas?.totalVitorias ?? 0)}
                />
                <CardEstatistica
                  titulo="Assist"
                  valor={formatarNumero(
                    team?.estatisticas?.jogosSemSofrerGol ?? 0
                  )}
                />
              </View>
            </View>
          </View>

          {/* 5. Seção Jogadores */}
          <View className="mb-4">
            <Text className="text-color-body font-urbanist font-bold text-xl mb-4">
              Jogadores
            </Text>

            {loadingJogadores ? (
              <View className="items-center py-6">
                <ActivityIndicator size="small" color="#25C552" />
              </View>
            ) : erroJogadores ? (
              <Text className="text-color-body font-urbanist text-sm">
                Não foi possível carregar os jogadores.
              </Text>
            ) : jogadores.length === 0 ? (
              <Text className="text-color-body font-urbanist text-sm">
                Nenhum jogador cadastrado.
              </Text>
            ) : (
              <View className="gap-2">
                {jogadores.map((jogador) => (
                  <ItemJogador key={jogador.ID_jogador} jogador={jogador} />
                ))}
              </View>
            )}

            <TouchableOpacity
              onPress={() => {}}
              activeOpacity={0.7}
              accessibilityRole="button"
              className="mt-5 w-full h-12 items-center justify-center border border-brand-primary"
              style={{ borderRadius: 999 }}
            >
              <Text className="text-color-body font-urbanist font-medium text-base">
                Adicionar jogador
              </Text>
            </TouchableOpacity>
          </View>
      </ScrollView>
    </SafeAreaView>
  );
}

interface CardEstatisticaProps {
  readonly titulo: string;
  readonly valor: string;
}

function CardEstatistica({ titulo, valor }: CardEstatisticaProps) {
  return (
    <View
      className="bg-brand-primary rounded-xl justify-between px-3 py-3 items-center"
      style={{ width: 96, minHeight: 104 }}
    >
      <Text className="text-color-body font-urbanist font-medium text-base text-center leading-5">
        {titulo}
      </Text>
      <Text className="text-color-body font-urbanist font-bold text-3xl text-center">
        {valor}
      </Text>
    </View>
  );
}

interface ItemJogadorProps {
  readonly jogador: Jogador;
}

function ItemJogador({ jogador }: ItemJogadorProps) {
  const nomeCompleto = [jogador.NM_jogador, jogador.sobrenome]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <View className="flex-row items-center bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl px-4 py-3">
      {jogador.foto ? (
        <Image
          source={{ uri: jogador.foto }}
          style={{ width: 44, height: 44, borderRadius: 22 }}
          resizeMode="cover"
        />
      ) : (
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: "#2A2A2A",
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: "#4A4A4A",
          }}
        >
          <Ionicons name="person" size={22} color="#888" />
        </View>
      )}

      <View className="flex-1 ml-3">
        <Text
          className="text-color-body font-urbanist text-base"
          numberOfLines={1}
        >
          {nomeCompleto || "Jogador"}
        </Text>
        {jogador.posicao ? (
          <Text
            className="text-gray-3 font-urbanist text-xs mt-0.5"
            numberOfLines={1}
          >
            {jogador.posicao}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
