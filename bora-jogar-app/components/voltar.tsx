import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Componente de botao de voltar reutilizavel
// O botao de voltar pode ser usado em qualquer lugar do aplicativo
export default function Voltar() {
    const insets = useSafeAreaInsets();

    return (
        <TouchableOpacity
            onPress={() => {
                router.back()
            }}
            hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
            className='items-start justify-start w-full'
        >
            <View
                className='flex-row bg-transparent gap-2 w-full'
                style={{ marginTop: insets.top + 12, paddingVertical: 8 }}
            >
                <ChevronLeft size={26} color="#E8EAED" />
            </View>
        </TouchableOpacity>
    )
}
