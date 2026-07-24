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
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { useTheme } from "@/context/themeContext";
import api from "@/services/axios";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "expo-router";
import { parseTeamAvailabilityParam, serializeTeamAvailability, TimeAvailabilityDay } from "@/utils/teamAvailability";
import Modal from "react-native-modal";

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
  totalJogadores?: number;
  endereco?: string;
  categoria?: Array<{
    ID_categoria: number;
    categoria: string;
  }>;
  modalidades?: Array<{
    ID_modalidade: number;
    modalidade: string;
  }>;
  disponibilidade?: TimeAvailabilityDay[];
  Categoria?: string | null;
  distanciaKm?: number | null;
}

function getParamValue(value?: string | string[]) {
    if (Array.isArray(value)) return value[0] ?? "";
    return value ?? "";
}

function normalizarTexto(value?: string | null) {
    return (value ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function disponibilidadeCombina(
    disponibilidadeTime: TimeAvailabilityDay[] | undefined,
    disponibilidadeFiltro: TimeAvailabilityDay[]
) {
    if (!disponibilidadeFiltro.length) {
        return true;
    }

    const disponibilidadeNormalizada = Array.isArray(disponibilidadeTime)
        ? disponibilidadeTime
        : [];

    return disponibilidadeFiltro.some((diaFiltro) => {
        const diaTime = disponibilidadeNormalizada.find(
            (item) => item.diaSemana === diaFiltro.diaSemana
        );

        if (!diaTime) {
            return false;
        }

        return (
            (diaFiltro.manha && diaTime.manha) ||
            (diaFiltro.tarde && diaTime.tarde) ||
            (diaFiltro.noite && diaTime.noite)
        );
    });
}

// Tela inicial para a pessoa ir para o login ou cadastro
// Será, posteriormente, adicionado um if logado para mandar a pessoa pra home
export default function TelaInicial() {
    const navigation = useNavigation();
    const searchParams = useLocalSearchParams<{
        busca?: string;
        disponibilidade?: string;
        modalidade?: string;
        categoria?: string;
    }>();
    const { user, token, loading: authLoading } = useAuth();
    const { team, loading, fetchTeamResumo } = useTeam();
    const { setBrandColor, brandColor } = useTheme();
    const [timesAdversarios, setTimesAdversarios] = useState<TimeItem[]>([]);
    const [loadingTimes, setLoadingTimes] = useState(false);
    const [indexTimeAtual, setIndexTimeAtual] = useState(0);
    const [scrollHabilitado, setScrollHabilitado] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [timeCurtido, setTimeCurtido] = useState<TimeItem | null>(null);
    const [favoritos, setFavoritos] = useState<number[]>([]);
    const buscaFiltro = getParamValue(searchParams.busca);
    const modalidadeFiltro = getParamValue(searchParams.modalidade);
    const categoriaFiltro = getParamValue(searchParams.categoria);
    const disponibilidadeFiltro = parseTeamAvailabilityParam(
        getParamValue(searchParams.disponibilidade)
    );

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

    useEffect(() => {
        const idsFavoritos = (team?.favoritos ?? []).map((item) => item.ID_time);
        setFavoritos(idsFavoritos);
    }, [team?.favoritos]);

    useEffect(() => {
        setIndexTimeAtual(0);
    }, [buscaFiltro, modalidadeFiltro, categoriaFiltro, searchParams.disponibilidade, timesAdversarios.length]);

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
        if (!timesFiltrados.length) return;

        setIndexTimeAtual((prev) => {
            if (prev >= timesFiltrados.length - 1) return 0;
            return prev + 1;
        });
        }

        function formatarEndereco(endereco?: string) {
            if (!endereco) return "Local nao informado";
            return endereco;
        }

        function abrirCriacaoConvite(time: TimeItem) {
            router.push({
                pathname: "/(tabs)/convites/criarConvite",
                params: {
                    idTime: String(time.ID_time),
                    nomeTime: time.NM_time,
                    fotoTime: time.anexo?.public_url ?? time.Anexo?.public_url ?? "",
                    localizacao: formatarEndereco(time.endereco),
                    categoria:
                        time.categoria?.map((item) => item.categoria).filter(Boolean).join(", ") ||
                        time.Categoria ||
                        "Categoria nao informada",
                    jogadores: String(time.totalJogadores ?? 0),
                },
            });
        }

        async function favoritarTimeNoLike(idTime: number) {
            if (!user?.ID_usuario) return;
            if (favoritos.includes(idTime)) return;

            try {
                setFavoritos((prev) => [...prev, idTime]);
                await api.post(`/time/usuario/${user.ID_usuario}/favorito/${idTime}`);
                await fetchTeamResumo(user.ID_usuario);
            } catch (error) {
                setFavoritos((prev) => prev.filter((id) => id !== idTime));
                console.log("Erro ao favoritar time pelo like:", error);
            }
        }

        function handleLikeTime() {
            const proximoCurtido = timesFiltrados[indexTimeAtual];

            proximoTime();

            if (!proximoCurtido) {
                return;
            }

            void favoritarTimeNoLike(proximoCurtido.ID_time);
            setTimeCurtido(proximoCurtido);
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
    const timesFiltrados = timesAdversarios.filter((time) => {
        const matchBusca = buscaFiltro
            ? time.NM_time.toLowerCase().includes(buscaFiltro.toLowerCase())
            : true;

        const matchCategoria = categoriaFiltro
            ? normalizarTexto(
                time.categoria?.map((item) => item.categoria).filter(Boolean).join(", ") ||
                time.Categoria
            ).includes(normalizarTexto(categoriaFiltro))
            : true;

        const matchModalidade = modalidadeFiltro
            ? (time.modalidades ?? []).some(
                (item) =>
                    normalizarTexto(item.modalidade) === normalizarTexto(modalidadeFiltro)
            )
            : true;

        const matchDisponibilidade = disponibilidadeCombina(
            time.disponibilidade,
            disponibilidadeFiltro
        );

        return (
            matchBusca &&
            matchCategoria &&
            matchModalidade &&
            matchDisponibilidade
        );
    });

    const ultimosJogos = [
    ...(team?.ultimasPartidasCasa ?? []),
    ...(team?.ultimasPartidasFora ?? []),
    ]
    .sort(
        (a, b) =>
        new Date(b.convite?.DT_partida ?? 0).getTime() - new Date(a.convite?.DT_partida ?? 0).getTime()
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
                <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 }}>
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
                                times={timesFiltrados}
                                indexAtual={indexTimeAtual}
                                onLike={handleLikeTime}
                                onDislike={proximoTime}
                                onFilterPress={() =>
                                    router.push({
                                        pathname: "/filtros-pesquisa",
                                        params: {
                                            origem: "home",
                                            ...(buscaFiltro.trim() ? { busca: buscaFiltro.trim() } : {}),
                                            ...(disponibilidadeFiltro.length
                                                ? {
                                                    disponibilidade: serializeTeamAvailability(
                                                        disponibilidadeFiltro
                                                    ),
                                                }
                                                : {}),
                                            ...(modalidadeFiltro ? { modalidade: modalidadeFiltro } : {}),
                                            ...(categoriaFiltro ? { categoria: categoriaFiltro } : {}),
                                        },
                                    })
                                }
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
                                    data={partida.convite?.DT_partida ?? ""}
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

        <Modal
            isVisible={!!timeCurtido}
            onBackdropPress={() => setTimeCurtido(null)}
            onBackButtonPress={() => setTimeCurtido(null)}
            animationIn="fadeIn"
            animationOut="fadeOut"
            backdropOpacity={0.6}
        >
            <View
                style={{
                    backgroundColor: "#333333",
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: "#4A4A4A",
                    paddingTop: 24,
                    paddingHorizontal: 24,
                    width: "100%",
                    maxWidth: 360,
                    alignSelf: "center",
                    alignItems: "center",
                }}
            >
                <Text
                    style={{ color: "#EDEDED", fontSize: 15, textAlign: "center", lineHeight: 22 }}
                    className="font-urbanist"
                >
                    {timeCurtido
                        ? `Você curtiu o time ${timeCurtido.NM_time}. Agora você pode criar um convite para combinar a partida.`
                        : ""}
                </Text>

                <View
                    style={{
                        height: 1,
                        backgroundColor: "#4A4A4A",
                        width: "115%",
                        marginTop: 20,
                    }}
                />

                <View
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        width: "100%",
                    }}
                >
                    <TouchableOpacity
                        onPress={() => setTimeCurtido(null)}
                        style={{
                            flex: 1,
                            paddingVertical: 14,
                            alignItems: "center",
                        }}
                    >
                        <Text
                            style={{ color: "#1E9E43" }}
                            className="font-urbanist font-medium text-[16px] mr-4"
                        >
                            Fechar
                        </Text>
                    </TouchableOpacity>

                    <View style={{ width: 1, alignSelf: "stretch", backgroundColor: "#4A4A4A" }} />

                    <TouchableOpacity
                        onPress={() => {
                            if (!timeCurtido) return;
                            const destino = timeCurtido;
                            setTimeCurtido(null);
                            abrirCriacaoConvite(destino);
                        }}
                        style={{
                            flex: 1,
                            paddingVertical: 14,
                            alignItems: "center",
                        }}
                    >
                        <Text
                            style={{ color: "#1E9E43" }}
                            className="font-urbanist font-medium text-[16px] ml-4"
                        >
                            Criar convite
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
        </View>
    </SafeAreaView>
    )
}
