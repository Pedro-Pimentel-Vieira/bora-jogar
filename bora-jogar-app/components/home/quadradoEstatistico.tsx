import React from "react";
import { View, Text } from "react-native";

interface QuadradoEstatisticoProps {
    readonly tipoEstatistica: string;
    readonly numero: string;
}

export default function QuadradoEstatistico({ tipoEstatistica, numero }: QuadradoEstatisticoProps) {
    return (
        <View className='flex flex-col py-2 pl-6 bg-brand-primary rounded-lg w-[45%]'>
            <Text className='text-color-body font-urbanist font-normal text-xs'>{tipoEstatistica}</Text>
            <Text className='text-color-body font-urbanist font-normal text-2xl'>{numero}</Text>
        </View>
    )
}