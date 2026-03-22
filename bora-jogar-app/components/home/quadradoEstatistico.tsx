import React from "react";
import { View, Text } from "react-native";

interface QuadradoEstatisticoProps {
    readonly tipoEstatistica: string;
    readonly numero: string;
}

export default function QuadradoEstatistico({ tipoEstatistica, numero }: QuadradoEstatisticoProps) {
    return (
        <View className="bg-brand-primary rounded-lg w-[45%] min-h-[110px] px-2 py-2 justify-between">
            <Text
                className="text-color-body font-urbanist text-xs text-center"
            >
                {tipoEstatistica}
            </Text>
            <Text className='text-color-body font-urbanist font-bold text-xl text-center mt-2'>{numero}</Text>
        </View>
    )
}