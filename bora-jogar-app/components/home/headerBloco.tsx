import React from "react";
import { TouchableOpacity, View, Text } from "react-native";

interface HeaderBlocoProps {
    readonly tipoBloco: string;
    readonly onPress: () => void;
}

export default function HeaderBloco({ tipoBloco, onPress }:  HeaderBlocoProps) {
    return (
        <View className='flex flex-row justify-between items-center mb-4'>
            <Text className='text-color-body font-urbanist font-bold text-xl'>{tipoBloco}</Text>
            <TouchableOpacity onPress={onPress}>
                <Text className='text-brand-primary font-urbanist font-normal text-sm underline'>Ver todos</Text>
            </TouchableOpacity>
        </View>
    )
}