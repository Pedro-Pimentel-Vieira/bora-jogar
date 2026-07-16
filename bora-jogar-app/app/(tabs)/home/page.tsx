import React, { useCallback, useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Image, ActivityIndicator, RefreshControl } from "react-native";
import Feather from '@expo/vector-icons/Feather';
import ProximoJogo from "@/components/home/proximoJogo";
import { FontAwesome } from "@expo/vector-icons";
import BlocoConvites from "@/components/home/blocoConvites";
import BlocoEstatisticas from "@/components/home/blocoEstatisticas";
import Matches from "@/components/home/match";
import UltimoJogo from "@/components/home/ultimoJogo";
import ConviteParaRegistrar from "@/components/home/conviteParaRegistrar";
import ConfirmarRegistro from "@/components/home/confirmarRegistro";
import { router, useFocusEffect } from "expo-router";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { useTheme } from "@/context/themeContext";
import api from "@/services/axios";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "expo-router";

interface Anexo {
  id: number;
  public_url?: string | null;
}

interface TimeItem {
  ID_time: number;
  NM_time: string;
  Anexo?: Anexo | null;
  anexo?: Anexo | null;
  totalPartidas?: number;
  distanciaKm?: number | null;
}

// Tela inicial para a pessoa ir para o login ou cadastro
// Será, posteriormente, adicionado um if logado para mandar a pessoa pra home
export default function TelaInicial() {
    const navigation = useNavigation();
    const { user, token, loading: authLoading } = useAuth();
    const { team, loading, fetchTeamResumo } = useTeam();
    const { setBrandColor, brandColor } = useTheme();
    const [timesAdversarios, setTimesAdversarios] = useState<TimeItem[]>([]);
    const [loadingTimes, setLoadingTimes] = useState(false);
    const [indexTimeAtual, setIndexTimeAtual] = useState(0);
    const [scrollHabilitado, setScrollHabilitado] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const buscarTimes = useCallback(async () => {
        try {
            setLoadingTimes(true);

            const params =
                team?.coordenadas && typeof team.raio === "number"
                    ? {
                        latitude: team.coordenadas.latitude,
                        longitude: team.coordenadas.longitude,
                        raioKm: team.raio,
                    }
                    : undefined;

            const response = await api.get("/time", { params });
            const lista = (response.data ?? []) as TimeItem[];

            const listaFiltrada = lista.filter(
                (item) => item.ID_time !== team?.ID_time
            );

            setTimesAdversarios(listaFiltrada);
        } catch (error) {
            console.log("Erro ao buscar times:", error);
        } finally {
            setLoadingTimes(false);
        }
    }, [team?.coordenadas, team?.raio, team?.ID_time]);

    useEffect(() => {
        if (team?.ID_time) {
            buscarTimes();
        }
    }, [team?.ID_time, buscarTimes]);

    async function onRefresh() {
        setRefreshing(true);
        try {
            await Promise.all([
                user?.ID_usuario ? fetchTeamResumo(user.ID_usuario) : Promise.resolve(),
                team?.ID_time ? buscarTimes() : Promise.resolve(),
            ]);
        } finally {
            setRefreshing(false);
        }
    }

    useFocusEffect(
        useCallback(() => {
            if (authLoading || !token || !user?.ID_usuario) {
                return;
            }

            fetchTeamResumo(user.ID_usuario);
        }, [authLoading, token, user?.ID_usuario, fetchTeamResumo])
    );

    function proximoTime() {
        if (!timesAdversarios.length) return;

        setIndexTimeAtual((prev) => {
            if (prev >= timesAdversarios.length - 1) return 0;
            return prev + 1;
        });
        }

        if (authLoading || (loading && !team)) {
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


    const convitesParaRegistrar = team?.convitesRegistrar ?? [];
    const partidasParaConfirmar = team?.partidasConfirmar ?? [];

    const ultimosJogos = [
    ...(team?.ultimasPartidasCasa ?? []),
    ...(team?.ultimasPartidasFora ?? []),
    ]
    .sort(
        (a, b) =>
        new Date(b.DT_partida).getTime() - new Date(a.DT_partida).getTime()
    )
    .slice(0, 2);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
            <View style={{ flex: 1, backgroundColor: "#333333" }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                style={{ flex: 1, backgroundColor: "#333333" }}
            >
                <ScrollView
                scrollEnabled={scrollHabilitado}
                contentContainerStyle={{ flexGrow: 1 }}
                showsVerticalScrollIndicator={true}
                showsHorizontalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#16a34a"
                        colors={["#16a34a"]}
                    />
                }
                >
                <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 40 }}>
                    {/* Topo com logo, nome do time e notificações */}
                    <View className='flex flex-row justify-between items-center'>
                        <TouchableOpacity 
                            className='flex flex-row gap-4 items-center'
                            onPress={() => router.push('/(tabs)/perfil/page')}
                        >
                            {team?.anexo?.public_url ? (
                                <Image
                                source={{ uri: team.anexo.public_url }}
                                style={{ width: 38, height: 38, borderRadius: 19 }}
                                resizeMode="cover"
                                />
                            ) : (
                                <FontAwesome name="user-circle-o" size={38} color="white" />
                            )}

                            <View>
                                <Text className='text-color-body font-urbanist font-normal text-lg'>{team?.NM_time ?? "Sem time"}</Text>
                            </View>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => { router.push('/(tabs)/notificacoes/page') }}> 
                            {/* Ícone de notificação */}
                            <Feather name='bell' size={24} color={'white'}/>
                        </TouchableOpacity>
                    </View>

                    {/* Bloco de próximo jogo */}
                    <View className='mt-8 gap-4'>
                        <ProximoJogo
                            temJogo={!!team?.proximaPartida}
                            data={team?.proximaPartida?.DT_partida ?? ""}
                            nomeTime1={team?.proximaPartida?.meuTime?.NM_time ?? ""}
                            nomeTime2={team?.proximaPartida?.adversario?.NM_time ?? ""}
                            fotoTime1={team?.proximaPartida?.meuTime?.Anexo?.public_url ?? ""}
                            fotoTime2={team?.proximaPartida?.adversario?.Anexo?.public_url ?? ""}
                            participantes={team?.totalJogadores ?? 0}
                        />

                        {/* Bloco de convites */}
                        <View className='mt-2'/>
                        <BlocoConvites convites={team?.convitesPendentes ?? []} />


                        {/* Bloco de estatísticas */}
                        <View className='mt-2'/>
                        <BlocoEstatisticas
                            totalPartidas={team?.estatisticas?.totalPartidas ?? 0}
                            totalGols={team?.estatisticas?.totalGols ?? 0}
                            totalVitorias={team?.estatisticas?.totalVitorias ?? 0}
                            jogosSemSofrerGol={team?.estatisticas?.jogosSemSofrerGol ?? 0}
                        />


                        {/* Bloco de achar adversários */}
                        <View className='mt-2'/>
                        {loadingTimes ? (
                            <Text className="text-white px-4">Carregando adversários...</Text>
                            ) : (
                            <Matches
                                times={timesAdversarios}
                                indexAtual={indexTimeAtual}
                                onLike={proximoTime}
                                onDislike={proximoTime}
                                onSwipeStateChange={(isSwiping) => setScrollHabilitado(!isSwiping)}
                            />
                        )}

                        {/* Bloco de últimos jogos (últimos 2) */}
                        <Text className='text-color-body font-urbanist font-bold text-xl'>Últimos jogos</Text>

                        <View className="mt-4 gap-4">
                            {partidasParaConfirmar.map((partida) => {
                              const adversario = partida.ID_time_um === team?.ID_time ? partida.time_dois : partida.time_um;
                              const golsMeuTime = partida.ID_time_um === team?.ID_time ? partida.gols_time_um : partida.gols_time_dois;
                              const golsAdversario = partida.ID_time_um === team?.ID_time ? partida.gols_time_dois : partida.gols_time_um;
                              return (
                                <ConfirmarRegistro
                                  key={partida.ID_partida}
                                  ID_partida={partida.ID_partida}
                                  DT_partida={partida.convite?.DT_partida ?? null}
                                  nomeTime1={team?.NM_time ?? ""}
                                  nomeTime2={adversario.NM_time}
                                  fotoTime1={team?.anexo?.public_url ?? null}
                                  fotoTime2={adversario.Anexo?.public_url ?? null}
                                  golsTime1={golsMeuTime}
                                  golsTime2={golsAdversario}
                                />
                              );
                            })}
                            {convitesParaRegistrar.map((convite, index) => (
                              <ConviteParaRegistrar
                                key={convite.ID_convite ?? index}
                                ID_convite={convite.ID_convite}
                                DT_partida={convite.DT_partida}
                                nomeTime1={team?.NM_time ?? ""}
                                nomeTime2={convite.adversario.NM_time}
                                fotoTime1={team?.anexo?.public_url ?? null}
                                fotoTime2={convite.adversario.foto}
                              />
                            ))}
                            {ultimosJogos.length > 0 ? (
                                ultimosJogos.map((partida) => (
                                <UltimoJogo
                                    key={partida.ID_partida}
                                    data={partida.DT_partida}
                                    nomeTime1={partida.time_um.NM_time}
                                    nomeTime2={partida.time_dois.NM_time}
                                    fotoTime1={partida.time_um.Anexo?.public_url ?? undefined}
                                    fotoTime2={partida.time_dois.Anexo?.public_url ?? undefined}
                                    participantes={team?.totalJogadores ?? 0}
                                    golsTimeUm={partida.gols_time_um}
                                    golsTimeDois={partida.gols_time_dois}
                                    ID_partida={partida.ID_partida}
                                />
                                ))
                            ) : (
                                <Text className="text-color-body font-urbanist">
                                Nenhum jogo encontrado.
                                </Text>
                            )}
                        </View>
                    </View>
                </View>
        </ScrollView>
        </KeyboardAvoidingView>
        </View>
    </SafeAreaView>
    )
}
