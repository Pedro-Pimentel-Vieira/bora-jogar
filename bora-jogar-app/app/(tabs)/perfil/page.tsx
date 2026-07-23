import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Pressable,
  Alert,
  TouchableWithoutFeedback,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useFocusEffect } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, MapPin, Phone, MoreVertical } from "lucide-react-native";
import { FontAwesome } from "@expo/vector-icons";

import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { useTheme } from "@/context/themeContext";
import api from "@/services/axios";
import BlocoEstatisticas from "@/components/home/blocoEstatisticas";
import { formatTeamAvailability } from "@/utils/teamAvailability";
const ImagemExcluirConta = require("../../../assets/images/Forgot password-bro 1.png");
import BlocoJogador, { JogadorData } from "@/components/convites/blocoJogador";

interface TransacaoResumo {
  saldoAtual: number;
  entradasMes: number;
  saidasMes: number;
}

function formatarMoeda(valor: number) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function PainelDoTime() {
  const { user, signOut } = useAuth();
  const { team, loading: loadingTeam, fetchTeamResumo } = useTeam();
  const { brandColor } = useTheme();
  const queryClient = useQueryClient();

  const [mostrarSaldo, setMostrarSaldo] = useState(true);
  const [menuAberto, setMenuAberto] = useState(false);
  const [modalExcluirVisivel, setModalExcluirVisivel] = useState(false);
  const [excluindoConta, setExcluindoConta] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  function fecharMenu() {
    setMenuAberto(false);
  }

  function navegarComMenu(callback: () => void) {
    fecharMenu();
    callback();
  }

  async function excluirConta() {
    if (!user?.ID_usuario || excluindoConta) {
      return;
    }

    try {
      setExcluindoConta(true);
      await api.delete(`/usuario/${user.ID_usuario}`);
      setModalExcluirVisivel(false);
      await signOut();
      router.replace("/login/logar");
    } catch (error) {
      console.log("Erro ao excluir conta:", error);
      Alert.alert("Erro", "Não foi possível excluir a conta. Tente novamente.");
    } finally {
      setExcluindoConta(false);
    }
  }

  async function sairDaConta() {
    try {
      await signOut();
      router.replace("/");
    } catch (error) {
      console.log("Erro ao sair da conta:", error);
      Alert.alert("Erro", "Não foi possível sair da conta.");
    }
  }

  function confirmarRemocao(idJogador: number) {
    Alert.alert(
      "Remover jogador?",
      "Tem certeza que deseja remover este jogador do time?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar",
          style: "destructive",
          onPress: () => void removerJogador(idJogador),
        },
      ]
    );
  }

  async function removerJogador(idJogador: number) {
    if (!idTime) return;

    try {
      await api.delete(`/time/${idTime}/jogador/${idJogador}`);
      queryClient.setQueryData<JogadorData[]>(
        ["perfil-jogadores", idTime],
        (prev) => (prev ?? []).filter((j) => j.ID_jogador !== idJogador)
      );
    } catch (error) {
      console.log("Erro ao remover jogador:", error);
      Alert.alert("Erro", "Não foi possível remover o jogador. Tente novamente.");
    }
  }

  const idTime = team?.ID_time;
  const cidade = team?.cidade ?? null;
  const estado = team?.estado ?? null;
  const localizacao =
    cidade && estado
      ? `${cidade}, ${estado}`
      : (cidade ?? estado ?? null);
  const telefone = team?.telefone ?? null;

  const {
    data: resumo,
    isLoading: loadingResumo,
    isError: erroResumo,
    refetch: refetchResumo,
  } = useQuery({
    queryKey: ["perfil-resumo", idTime],
    queryFn: async () => {
      const response = await api.get<TransacaoResumo>(`/transacao/resumo/${idTime}`);
      return response.data;
    },
    enabled: !!idTime,
    staleTime: 1000 * 60 * 5,
  });

  const {
    data: jogadores = [],
    isLoading: loadingJogadores,
    isError: erroJogadores,
    refetch: refetchJogadores,
  } = useQuery({
    queryKey: ["perfil-jogadores", idTime],
    queryFn: async () => {
      const response = await api.get<JogadorData[]>(`/time/jogadores/${idTime}`);
      return response.data || [];
    },
    enabled: !!idTime,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (user?.ID_usuario && !team) {
      fetchTeamResumo(user.ID_usuario);
    }
  }, [user?.ID_usuario, team, fetchTeamResumo]);

  const params = useLocalSearchParams();

  useEffect(() => {
    if (user?.ID_usuario) {
      fetchTeamResumo(user.ID_usuario);
    }

    refetchResumo();
    refetchJogadores();
  }, [user?.ID_usuario, idTime, params.refresh]);

  useFocusEffect(
    useCallback(() => {
      if (user?.ID_usuario) {
        fetchTeamResumo(user.ID_usuario);
      }
      if (idTime) {
        void refetchResumo();
        void refetchJogadores();
      }
    }, [user?.ID_usuario, idTime, fetchTeamResumo, refetchResumo, refetchJogadores])
  );

  async function onRefresh() {
    setRefreshing(true);
    try {
      await Promise.all([
        user?.ID_usuario ? fetchTeamResumo(user.ID_usuario) : Promise.resolve(),
        refetchResumo(),
        refetchJogadores(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }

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
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "#333333" }}
      edges={["top"]}
    >
      <ScrollView
        style={{ flex: 1, backgroundColor: "#333333" }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 32,
          paddingBottom: 100,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#16a34a"
            colors={["#16a34a"]}
          />
        }
      >
          {/* 1. Header */}
          <View className="flex-row items-center justify-between">
            <Text className="text-color-body font-urbanist font-bold text-[26px]">
              Painel do time
            </Text>
            <TouchableOpacity
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => setMenuAberto(true)}
              accessibilityRole="button"
              accessibilityLabel="Abrir menu de opções"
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
                  borderColor: brandColor,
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
                  borderColor: brandColor,
                }}
              >
                <FontAwesome name="soccer-ball-o" size={48} color="#EDEDED" />
              </View>
            )}

            <Text className="text-color-body font-urbanist font-bold text-xl mt-4">
              {team?.NM_time ?? "Sem time"}
            </Text>

            <View className="flex-row items-center mt-3 gap-1.5">
              <MapPin size={16} color={brandColor} />
              <Text className="text-gray-3 font-urbanist text-sm">
                {localizacao ?? "Localização não informada"}
              </Text>
            </View>

            <View className="flex-row items-center mt-1.5 gap-1.5">
              <Phone size={16} color={brandColor} />
              <Text className="text-gray-3 font-urbanist text-sm">
                {telefone ?? "Telefone não informado"}
              </Text>
            </View>
          </View>

          {/* 3. Card de Saldo Atual */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => router.push("/(tabs)/Financas/page")}
            accessibilityRole="button"
            accessibilityLabel="Abrir finanças do time"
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
          </TouchableOpacity>

          {/* 4. Seção Estatísticas */}
          <View className="mb-8">
            <BlocoEstatisticas
              totalPartidas={team?.estatisticas?.totalPartidas ?? 0}
              totalGols={team?.estatisticas?.totalGols ?? 0}
              totalVitorias={team?.estatisticas?.totalVitorias ?? 0}
              jogosSemSofrerGol={team?.estatisticas?.jogosSemSofrerGol ?? 0}
            />
          </View>

          {/* 5. Seção Jogadores */}
          <View className="mb-4">
            <Text className="text-color-body font-urbanist font-bold text-xl mb-4">
              Jogadores
            </Text>

            {loadingJogadores ? (
              <View className="items-center py-6">
                <ActivityIndicator size="small" color={brandColor} />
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
                {jogadores.map((jogador, index) => (
                  <BlocoJogador
                    key={jogador.ID_jogador || index}
                    jogador={jogador}
                    onPress={() =>
                      router.push(`/(tabs)/perfil/jogador/${jogador.ID_jogador}` as any)
                    }
                    onDelete={() => confirmarRemocao(jogador.ID_jogador)}
                  />
                ))}
              </View>
            )}

            <TouchableOpacity
              onPress={() => router.push("/(tabs)/perfil/buscarJogador" as any)}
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

      <Modal
        visible={menuAberto}
        transparent
        animationType="fade"
        onRequestClose={fecharMenu}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }}
          onPress={fecharMenu}
        >
          <View
            style={{
              position: "absolute",
              top: 80,
              right: 20,
              minWidth: 220,
              backgroundColor: "#2A2A2A",
              borderRadius: 12,
              borderWidth: 1,
              borderColor: "#4F4F4F",
              overflow: "hidden",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 8,
            }}
          >
            <ItemMenu
              label="Editar perfil"
              onPress={() =>
                navegarComMenu(() => router.push("/(tabs)/perfil/editar"))
              }
            />
            <SeparadorMenu />
            <ItemMenu
              label="Adicionar jogadores"
              onPress={() =>
                navegarComMenu(() =>
                  router.push("/(tabs)/perfil/buscarJogador" as any)
                )
              }
            />
            <SeparadorMenu />
            <ItemMenu
              label="Editar disponibilidade"
              onPress={() =>
                navegarComMenu(() =>
                  router.push("/(tabs)/perfil/editarDisponibilidade" as any)
                )
              }
            />
            <SeparadorMenu />
            <ItemMenu
              label="Excluir conta"
              destrutivo
              onPress={() => { fecharMenu(); setModalExcluirVisivel(true); }}
            />
            <SeparadorMenu />
            <ItemMenu
              label="Sair da conta"
              onPress={() =>
                navegarComMenu(() => {
                  void sairDaConta();
                })
              }
            />
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={modalExcluirVisivel}
        transparent
        animationType="fade"
        onRequestClose={() => setModalExcluirVisivel(false)}
      >
        <TouchableWithoutFeedback onPress={() => setModalExcluirVisivel(false)}
                    disabled={excluindoConta}>
          <View style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.6)",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 32,
          }}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={{
                backgroundColor: "#3D3D3D",
                borderRadius: 16,
                alignItems: "center",
                paddingHorizontal: 24,
                paddingTop: 24,
                paddingBottom: 0,
                width: "100%",
              }}>

                {/* Imagem */}
                <Image
                  source={ImagemExcluirConta}
                  style={{ width: 160, height: 160 }}
                  resizeMode="contain"
                />

                {/* Texto */}
                <Text style={{
                  color: "#EDEDED",
                  fontSize: 14,
                  textAlign: "center",
                  marginTop: 12,
                  lineHeight: 20,
                }}>
                  Você está prestes a{" "}
                  <Text style={{ fontWeight: "bold" }}>excluir</Text>
                  {" "}a sua conta.{"\n"}
                  Tem certeza que deseja prosseguir com esta ação?
                </Text>

                {/* Linha divisória entre texto e botões */}
                <View style={{
                  width: "100%",
                  height: 1,
                  backgroundColor: "#555555",
                  marginTop: 24,
                }} />

                {/* Botões */}
                <View style={{
                  flexDirection: "row",
                  width: "100%",
                }}>
                  <TouchableOpacity
                    onPress={() => setModalExcluirVisivel(false)}
                    disabled={excluindoConta}
                    style={{ flex: 1, alignItems: "center", paddingVertical: 14 }}
                  >
                    <Text style={{ color: brandColor, fontSize: 15, fontWeight: "600" }}>
                      Cancelar
                    </Text>
                  </TouchableOpacity>

                  {/* Linha divisória vertical entre os botões */}
                  <View style={{
                    width: 1,
                    backgroundColor: "#555555",
                  }} />

                  <TouchableOpacity
                    onPress={excluirConta}
                    disabled={excluindoConta}
                    style={{ flex: 1, alignItems: "center", paddingVertical: 14 }}
                  >
                    <Text style={{ color: brandColor, fontSize: 15, fontWeight: "600" }}>
                      {excluindoConta ? "Excluindo..." : "Prosseguir"}
                    </Text>
                  </TouchableOpacity>
                </View>

              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

interface ItemMenuProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly destrutivo?: boolean;
}

function ItemMenu({ label, onPress, destrutivo }: ItemMenuProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      style={{ paddingHorizontal: 16, paddingVertical: 14 }}
    >
      <Text
        className="font-urbanist text-base"
        style={{ color: destrutivo ? "#FF6B6B" : "#EDEDED" }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function SeparadorMenu() {
  return <View style={{ height: 1, backgroundColor: "#3A3A3A" }} />;
}