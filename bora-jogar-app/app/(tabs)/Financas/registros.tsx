import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import { SlidersHorizontal } from "lucide-react-native";

import Header from "@/components/header";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { useTheme } from "@/context/themeContext";
import api from "@/services/axios";

interface EtiquetaTransacao {
  ID_etiqueta: number;
  etiqueta: string;
}

interface Transacao {
  ID_transacao: number;
  valor: number;
  titulo: string;
  tipo: string;
  descricao?: string | null;
  data: string;
  ID_time: number;
  etiquetas: EtiquetaTransacao[];
}

type FiltroTipo = "saida" | "todas" | "entrada";

function formatarMoeda(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarData(data: string) {
  return new Date(data).toLocaleDateString("pt-BR");
}

export default function RegistrosPage() {
  const { user } = useAuth();
  const { team, loading: loadingTeam, fetchTeamResumo } = useTeam();
  const { brandColor } = useTheme();

  const [filtro, setFiltro] = useState<FiltroTipo>("todas");
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [loadingTransacoes, setLoadingTransacoes] = useState(false);
  const [erroTransacoes, setErroTransacoes] = useState(false);

  const idTime = team?.ID_time;

  const buscarTransacoes = useCallback(async () => {
    if (!idTime) return;
    try {
      setLoadingTransacoes(true);
      setErroTransacoes(false);
      const response = await api.get<Transacao[]>(`/transacao/${idTime}`);
      setTransacoes(response.data ?? []);
    } catch (error) {
      console.log("Erro ao buscar transações:", error);
      setErroTransacoes(true);
      setTransacoes([]);
    } finally {
      setLoadingTransacoes(false);
    }
  }, [idTime]);

  useEffect(() => {
    if (user?.ID_usuario && !team) {
      fetchTeamResumo(user.ID_usuario);
    }
  }, [fetchTeamResumo, team, user?.ID_usuario]);

  useFocusEffect(
    useCallback(() => {
      if (user?.ID_usuario) {
        fetchTeamResumo(user.ID_usuario);
      }
      buscarTransacoes();
    }, [buscarTransacoes, fetchTeamResumo, user?.ID_usuario])
  );

  useEffect(() => {
    buscarTransacoes();
  }, [buscarTransacoes]);

  const transacoesFiltradas = useMemo(() => {
    if (filtro === "todas") {
      return transacoes;
    }

    return transacoes.filter((transacao) => transacao.tipo === filtro);
  }, [filtro, transacoes]);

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
        <ActivityIndicator size="large" color={brandColor} />
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <Header
        titulo="Registros"
        mostrarVoltar
        onPressVoltar={() => router.replace("/(tabs)/Financas/page")}
        botaoDireita={<SlidersHorizontal size={22} color={brandColor} />}
      />

      <View className="px-5 pt-1">
        <View className="mb-6 flex-row items-center justify-between">
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setFiltro("saida")}
            className={`rounded-xl px-5 py-3 ${filtro === "saida" ? "bg-[#FF5252]" : "bg-transparent"}`}
          >
            <Text
              className={`font-urbanist text-[18px] ${filtro === "saida" ? "text-[#2B2B2B]" : "text-color-body"}`}
            >
              Saídas
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setFiltro("todas")}
            className={`rounded-xl px-7 py-3 ${filtro === "todas" ? "bg-[#B1E1BE]" : "bg-transparent"}`}
          >
            <Text
              className={`font-urbanist text-[18px] ${filtro === "todas" ? "text-[#2B2B2B]" : "text-color-body"}`}
            >
              Todas
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setFiltro("entrada")}
            className={`rounded-xl px-4 py-3 ${filtro === "entrada" ? "bg-[#25C552]" : "bg-transparent"}`}
          >
            <Text
              className={`font-urbanist text-[18px] ${filtro === "entrada" ? "text-[#2B2B2B]" : "text-color-body"}`}
            >
              Entradas
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: "#333333" }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 100,
        }}
        showsVerticalScrollIndicator={false}
      >
        {loadingTransacoes ? (
          <View className="py-6 items-center">
            <ActivityIndicator size="small" color={brandColor} />
          </View>
        ) : erroTransacoes ? (
          <Text className="font-urbanist text-sm text-color-body">
            Não foi possível carregar as transações.
          </Text>
        ) : transacoesFiltradas.length === 0 ? (
          <Text className="font-urbanist text-sm text-color-body">
            Nenhuma transação encontrada.
          </Text>
        ) : (
          <View className="gap-4">
            {transacoesFiltradas.map((transacao) => {
              const etiquetaPrincipal =
                transacao.etiquetas?.[0]?.etiqueta ?? "Sem etiqueta";
              const corValor =
                transacao.tipo === "saida" ? "#EC6A5F" : "#25C552";
              const prefixo = transacao.tipo === "saida" ? "-" : "+";

              return (
                <View
                  key={transacao.ID_transacao}
                  className="rounded-2xl px-4 py-4"
                  style={{ backgroundColor: "#3A3A3A" }}
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-4">
                      <Text className="mb-2 font-urbanist text-[18px] font-medium text-color-body">
                        {transacao.titulo}
                      </Text>

                      <View
                        className="self-start rounded-full px-3 py-1"
                        style={{ backgroundColor: "#2D7D41" }}
                      >
                        <Text className="font-urbanist text-[12px] text-color-body">
                          {etiquetaPrincipal}
                        </Text>
                      </View>
                    </View>

                    <View className="items-end">
                      <Text
                        className="font-urbanist text-[16px] font-medium"
                        style={{ color: corValor }}
                      >
                        {`${prefixo} ${formatarMoeda(transacao.valor)}`}
                      </Text>
                      <Text className="mt-1 font-urbanist text-[12px] text-[#BEBEBE]">
                        {formatarData(transacao.data)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
