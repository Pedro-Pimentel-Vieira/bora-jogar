import React, { useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

import Botao from "@/components/botao";
import DisponibilidadeTimeInput from "@/components/disponibilidadeTimeInput";
import Header from "@/components/header";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import {
  formatTeamAvailability,
  TimeAvailabilityDay,
  validateTeamAvailability,
} from "@/utils/teamAvailability";

const ROTA_PERFIL = "/(tabs)/perfil/page" as const;

export default function EditarDisponibilidade() {
  const { user } = useAuth();
  const { team, fetchTeamResumo } = useTeam();

  const [disponibilidade, setDisponibilidade] = useState<TimeAvailabilityDay[]>(
    team?.disponibilidade ?? []
  );
  const [erroDisponibilidade, setErroDisponibilidade] = useState<
    string | undefined
  >();
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    setDisponibilidade(team?.disponibilidade ?? []);
  }, [team?.disponibilidade]);

  const resumoDisponibilidade = useMemo(
    () => formatTeamAvailability(disponibilidade),
    [disponibilidade]
  );

  function voltarParaPerfil() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace(ROTA_PERFIL);
  }

  function descartarAlteracoes() {
    setDisponibilidade(team?.disponibilidade ?? []);
    setErroDisponibilidade(undefined);
    voltarParaPerfil();
  }

  async function salvarDisponibilidade() {
    if (!team?.ID_time) {
      Alert.alert("Erro", "Nao foi possivel identificar o time atual.");
      return;
    }

    const erroValidacao = validateTeamAvailability(disponibilidade);
    if (erroValidacao) {
      setErroDisponibilidade(erroValidacao);
      return;
    }

    try {
      setSalvando(true);
      setErroDisponibilidade(undefined);

      await api.patch(`/time/${team.ID_time}`, {
        disponibilidade,
      });

      if (user?.ID_usuario) {
        await fetchTeamResumo(user.ID_usuario);
      }

      voltarParaPerfil();
    } catch (error: any) {
      console.log(
        "Erro ao atualizar disponibilidade:",
        error?.response?.data ?? error?.message
      );
      Alert.alert(
        "Erro ao salvar",
        error?.response?.data?.message ??
          "Nao foi possivel atualizar a disponibilidade. Tente novamente."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <Header
        titulo="Editar disponibilidade"
        mostrarVoltar
        onPressVoltar={descartarAlteracoes}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 8,
          paddingBottom: 40,
          gap: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            borderWidth: 1,
            borderColor: "#4F4F4F",
            borderRadius: 16,
            padding: 16,
            backgroundColor: "#2F3133",
          }}
        >
          <Text className="text-color-body font-urbanist font-bold text-lg mb-2">
            Data
          </Text>
          <Text className="text-gray-3 font-urbanist text-sm leading-5">
            Selecione os dias e períodos em que o time costuma estar disponível
            para facilitar combinações de partidas.
          </Text>
        </View>

        <DisponibilidadeTimeInput
          value={disponibilidade}
          onChange={(value) => {
            setDisponibilidade(value);
            if (erroDisponibilidade) {
              setErroDisponibilidade(undefined);
            }
          }}
          errorMessage={erroDisponibilidade}
        />

        <View
          style={{
            borderWidth: 1,
            borderColor: "#4F4F4F",
            borderRadius: 16,
            padding: 16,
            backgroundColor: "#2F3133",
          }}
        >
          <Text className="text-color-body font-urbanist font-bold text-base mb-3">
            Resumo
          </Text>

          {resumoDisponibilidade.length ? (
            <View className="gap-2">
              {resumoDisponibilidade.map((item) => (
                <Text
                  key={item}
                  className="text-color-body font-urbanist text-sm leading-5"
                >
                  {item}
                </Text>
              ))}
            </View>
          ) : (
            <Text className="text-gray-3 font-urbanist text-sm">
              Nenhuma disponibilidade selecionada.
            </Text>
          )}
        </View>

        <Botao
          texto="Salvar disponibilidade"
          onPress={() => {
            void salvarDisponibilidade();
          }}
          estaSubmetendo={salvando}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
