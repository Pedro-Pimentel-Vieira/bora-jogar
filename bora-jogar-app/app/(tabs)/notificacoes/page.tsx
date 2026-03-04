import { View, Text } from "react-native";

export default function TelaNotificacoes() {
    return (
        <View className='flex-1 bg-[#333333] p-4'>
            <Text className='text-color-body font-urbanist font-bold text-xl mb-4'>Notificações</Text>
            {/* Aqui você pode adicionar os componentes de notificações */}
            <Text className='text-color-body font-urbanist font-normal text-base'>Nenhuma notificação no momento.</Text>
        </View>
    );
}