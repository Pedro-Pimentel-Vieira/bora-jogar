import Svg, { Path } from 'react-native-svg';
import React from 'react';
import { Platform, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';

// Componente de botão de voltar reutilizável
// O botão de voltar pode ser usado em qualquer lugar do aplicativo
export default function Voltar() {
    return (
        <TouchableOpacity
            onPress={() => {
                router.back()
            }}     
            className='items-start justify-start w-full'
        >
            <View className={`flex-row ${ Platform.OS === 'ios' ? 'mt-14' : 'mt-10'} bg-transparent gap-2 w-full`}>

                <Svg width="8" height="12" viewBox="0 0 8 12" fill="none">
                    <Path d="M7.41 1.41L6 0L0 6L6 12L7.41 10.59L2.83 6L7.41 1.41Z" fill="#E8EAED"/>
                </Svg>
            </View>
        </TouchableOpacity>
    )
}