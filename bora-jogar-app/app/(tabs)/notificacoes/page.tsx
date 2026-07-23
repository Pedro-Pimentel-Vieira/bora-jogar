import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useEffect, useState } from "react";
import api from "@/services/axios";
import { useAuth } from "@/context/authContext";
import Header from "@/components/header";
import { SafeAreaView } from "react-native-safe-area-context";

interface Notificacao {
    ID_notificacao: number;
    mensagem: string;
    leitura: boolean;
    data_hora: string;
    role: string;
    status?: string | null;
    ID_usuario: number;
    convite?: {
        aceito?: boolean | null;
        time_enviou?: {
            NM_time?: string;
            Nm_time?: string;
        };
    };
}

interface NotificacoesResponse {
    notificacao_usuario: Notificacao[];
}

function BlocoNotificacao({ notificacao }: { notificacao: Notificacao }) {
    const dataFormatada = new Date(notificacao.data_hora).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
    const horaFormatada = new Date(notificacao.data_hora).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
    });

    const ehConvite = notificacao.role?.toLowerCase() === "convite";
    const nomeTimeConvite = notificacao.convite?.time_enviou?.NM_time ?? notificacao.convite?.time_enviou?.Nm_time ?? "Time não informado";

    const status = ehConvite
        ? notificacao.convite?.aceito === null || typeof notificacao.convite?.aceito === "undefined"
            ? "Aguardando Confirmação"
            : notificacao.convite.aceito
                ? "Aceito"
                : "Recusado"
        : notificacao.status ?? "Sem status";

    return (
        <View className='bg-[#1FA645] rounded-xl p-4 mb-3'>
            <Text className='text-white font-urbanist font-medium text-base mb-1'>
                {ehConvite ? "Convite de Partida" : notificacao.mensagem}
            </Text>
            {ehConvite && (
                <Text className='text-white font-urbanist font-medium text-base mb-1'>
                    {nomeTimeConvite}
                </Text>
            )}
            <Text className='text-white/70 font-urbanist text-xs mb-3'>
                Recebido em {dataFormatada} às {horaFormatada}
            </Text>
            <View className='bg-white/20 self-start rounded-lg px-3 py-1'>
                <Text className='text-white font-urbanist font-medium text-xs'>
                    {status}
                </Text>
            </View>
        </View>
    );
}

export default function TelaNotificacoes() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    async function carregarNotificacoes() {
        if (!user.ID_usuario) return;

        setLoading(true);
        try {
            const response = await api.get<NotificacoesResponse | Notificacao[]>(`/notificacao/usuario/${user.ID_usuario}`);
            const data = response.data;

            if (Array.isArray(data)) {
                setNotificacoes(data);
            } else {
                setNotificacoes(data?.notificacao_usuario ?? []);
            }
        } catch (error) {
            console.error("Erro ao carregar notificações:", error);
            setNotificacoes([]);
        } finally {
            setLoading(false);
        }
    }

    async function limparNotificacoes() {
        try {
            await api.delete(`notificacao/usuario/${user.ID_usuario}`);
            setNotificacoes([]);
        } catch (error) {
            console.error("Erro ao limpar notificações:", error);
        }
    }

    useEffect(() => {
        if (user.ID_usuario) {
            carregarNotificacoes();
        }
    }, [user.ID_usuario]);

    async function onRefresh() {
        setRefreshing(true);
        await carregarNotificacoes();
        setRefreshing(false);
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
        <View className='flex-1 bg-[#333333]'>
            {/* Header */}
            <Header
                titulo="Notificações"
                mostrarVoltar
                botaoDireita={
                    <TouchableOpacity onPress={limparNotificacoes}>
                        <Text className='text-[#25C552] font-urbanist font-medium text-[15px] underline'>Limpar</Text>
                    </TouchableOpacity>
                }
            />

            {/* Lista de notificações */}
            <ScrollView
                className='flex-1 px-4 pt-4'
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#16a34a"
                        colors={["#16a34a"]}
                    />
                }
            >
                {notificacoes && notificacoes.length > 0 ? (
                    notificacoes.map((notificacao) => (
                        <BlocoNotificacao key={notificacao.ID_notificacao} notificacao={notificacao} />
                    ))
                ) : (
                    <View className='flex-1 items-center justify-center pt-20'>
                        <Text className='text-white/50 font-urbanist text-base'>
                            {loading ? 'Carregando...' : 'Nenhuma notificação'}
                        </Text>
                    </View>
                )}
            </ScrollView>
        </View>
        </SafeAreaView>
    );
}