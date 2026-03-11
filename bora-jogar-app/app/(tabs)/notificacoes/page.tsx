import { Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Path, Svg } from "react-native-svg";
import { use, useEffect, useState } from "react";
import api from "@/services/axios";
import { useAuth } from "@/context/authContext";

interface Notificacao {
    ID_notificacao: number;
    mensagem: string;
    leitura: boolean;
    data_hora: string;
    role: string;
    ID_usuario: number;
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

    return (
        <View className='bg-[#25C552] rounded-xl p-4 mb-3'>
            <Text className='text-white font-urbanist font-semibold text-base mb-1'>
                {notificacao.mensagem}
            </Text>
            <Text className='text-white/70 font-urbanist text-xs mb-3'>
                Recebido em {dataFormatada} às {horaFormatada}
            </Text>
            <View className='bg-white/20 self-start rounded-lg px-3 py-1'>
                <Text className='text-white font-urbanist font-medium text-xs'>
                    {notificacao.role}
                </Text>
            </View>
        </View>
    );
}

export default function TelaNotificacoes() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);

    async function carregarNotificacoes() {
        setLoading(true);
        try {
            const response = await api.get<NotificacoesResponse>(`usuario/notificacoes/${user.ID_usuario}`);
            setNotificacoes(response.data.notificacao_usuario || []);
        } catch (error) {
            console.error("Erro ao carregar notificações:", error);
            setNotificacoes([]);
        } finally {
            setLoading(false);
        }
    }

    async function limparNotificacoes() {
        try {
            await api.delete(`usuario/limparnotificacoes/${user.ID_usuario}`);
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

    return (
        <View className='flex-1 bg-[#333333]'>
            {/* Header */}
            <View className={`flex-row items-center px-4 pb-4 gap-3 ${Platform.OS === 'ios' ? 'pt-14' : 'pt-10'}`}>
                <TouchableOpacity onPress={() => router.back()} className='pl-1'>
                    <Svg width="16" height="16" viewBox="0 0 8 12" fill="none">
                        <Path d="M7.41 1.41L6 0L0 6L6 12L7.41 10.59L2.83 6L7.41 1.41Z" fill="#E8EAED" />
                    </Svg>
                </TouchableOpacity>

                <Text className='flex-1 text-color-body font-urbanist font-bold text-[23px]'>Notificações</Text>

                <TouchableOpacity onPress={limparNotificacoes}>
                    <Text className='text-[#25C552] font-urbanist font-medium text-[15px] underline'>Limpar</Text>
                </TouchableOpacity>
            </View>

            {/* Lista de notificações */}
            <ScrollView className='flex-1 px-4 pt-4' showsVerticalScrollIndicator={false}>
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
    );
}