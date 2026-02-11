import { AntDesign } from "@expo/vector-icons";
import React from "react";
import { View, Text, Touchable, TouchableOpacity } from "react-native";

interface ProximoJogoProps {
    readonly data: string;
    readonly nomeTime1: string;
    readonly nomeTime2: string;
    readonly fotoTime1?: string;
    readonly fotoTime2?: string;
    readonly participantes: number;
    readonly golsTimeUm: number;
    readonly golsTimeDois: number;
    readonly verMais: () => void;
}

export default function UltimoJogo({ data, nomeTime1, nomeTime2, fotoTime1, fotoTime2, participantes, golsTimeUm, golsTimeDois, verMais }: ProximoJogoProps) {
    // Formata a data para o formato "dd/mm/yyyy"
    const date = new Date(data);

    // Formata a data como "11 mar" (dia e mês)
    const optionsDate: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" as const };
    const formattedDate = date.toLocaleDateString('es-ES', optionsDate).replace('.', '').toLowerCase();

    // Formata a hora de início e fim
    const optionsTime: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hour12: false };
    const startTimeStr = date.toLocaleTimeString('es-ES', optionsTime);

    // Final formatted string
    const resultadoData = `${formattedDate} · ${startTimeStr} · ${participantes} participantes`;

    return (
        <View className='bg-color-background flex flex-col items-center justify-center w-full shadow-color-background shadow-xl rounded-xl'>
            <View className='gap-4 flex flex-col items-center justify-center px-4 pb-2 pt-6 w-full'>
                <View className='flex flex-row items-center justify-center gap-2'>
                    <Text className='text-color-body text-xs font-bold font-urbanist'>{nomeTime1}</Text>
                    <AntDesign name="smile-circle" size={24} color="white" />
                    <Text className='text-color-body text-sm font-bold font-urbanist'>{golsTimeUm}</Text>
                    <AntDesign name="close" size={16} color={"white"} />
                    <Text className='text-color-body text-sm font-bold font-urbanist'>{golsTimeDois}</Text>
                    <AntDesign name="smile-circle" size={24} color="white" />
                    <Text className='text-color-body text-xs font-bold font-urbanist'>{nomeTime2}</Text>
                </View>
            </View>
            <View className='border border-gray-1 w-full'/>
            <View className='flex flex-row items-center justify-around gap-2 px-4 pt-2 pb-4 w-full'>
                <Text className='text-center text-white font-urbanist font-semibold'>{resultadoData}</Text>
                <TouchableOpacity onPress={verMais}>
                    <Text className="text-xs font-urbanist text-brand-primary">Ver detalhes</Text>
                </TouchableOpacity>
            </View>
        </View>
    )
}
