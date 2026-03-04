import { Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { Path, Svg } from "react-native-svg";

interface Notificacao {
    ID_notificacao: number;
    mensagem: string;
    leitura: boolean;
    data: Date;
    role: string;
    ID_usuario: number;
}

function BlocoNotificacao({ notificacao }: { notificacao: Notificacao }) {
    const dataFormatada = new Date(notificacao.data).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
    const horaFormatada = new Date(notificacao.data).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
    });

    return (
        <View className='bg-[#25C552] rounded-xl p-4 mb-3'>
            <Text className='text-white font-urbanist font-semibold text-base mb-1'>
                {notificacao.mensagem}
            </Text>
            <Text className='text-white/70 font-urbanist text-xs mb-3'>
                {dataFormatada} às {horaFormatada}
            </Text>
            <View className='bg-white/20 self-start rounded-lg px-3 py-1'>
                <Text className='text-white font-urbanist font-medium text-xs'>
                    {notificacao.role}
                </Text>
            </View>
        </View>
    );
}

// Dados de exemplo — remover ao conectar com o backend
const notificacoesExemplo: Notificacao[] = [
    {
        ID_notificacao: 1,
        mensagem: "Você foi convidado para um jogo amanhã às 18h.",
        leitura: false,
        data: new Date('2026-03-04T16:00:00'),
        role: "Jogador",
        ID_usuario: 1,
    },
    {
        ID_notificacao: 2,
        mensagem: "Sua partida de sábado foi confirmada.",
        leitura: true,
        data: new Date('2026-03-03T10:30:00'),
        role: "Capitão",
        ID_usuario: 1,
    },
    {
        ID_notificacao: 3,
        mensagem: "O resultado do seu último jogo foi publicado.",
        leitura: true,
        data: new Date('2026-03-01T08:15:00'),
        role: "Jogador",
        ID_usuario: 1,
    },
];

export default function TelaNotificacoes() {
    return (
        <View className='flex-1 bg-[#333333]'>
            {/* Header */}
            <View className={`flex-row items-center px-4 pb-4 gap-3 ${Platform.OS === 'ios' ? 'pt-14' : 'pt-10'}`}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Svg width="8" height="12" viewBox="0 0 8 12" fill="none">
                        <Path d="M7.41 1.41L6 0L0 6L6 12L7.41 10.59L2.83 6L7.41 1.41Z" fill="#E8EAED" />
                    </Svg>
                </TouchableOpacity>

                <Text className='flex-1 text-color-body font-urbanist font-bold text-xl'>Notificações</Text>

                <TouchableOpacity>
                    <Text className='text-[#25C552] font-urbanist font-medium text-base'>Limpar</Text>
                </TouchableOpacity>
            </View>

            {/* Lista de notificações */}
            <ScrollView className='flex-1 px-4' showsVerticalScrollIndicator={false}>
                {notificacoesExemplo.map((notificacao) => (
                    <BlocoNotificacao key={notificacao.ID_notificacao} notificacao={notificacao} />
                ))}
            </ScrollView>
        </View>
    );
}