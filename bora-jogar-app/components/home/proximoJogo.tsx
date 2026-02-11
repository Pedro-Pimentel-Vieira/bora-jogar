import { AntDesign } from "@expo/vector-icons";
import React from "react";
import { View, Text } from "react-native";

interface ProximoJogoProps {
    readonly data: string;
    readonly nomeTime1: string;
    readonly nomeTime2: string;
    readonly fotoTime1?: string;
    readonly fotoTime2?: string;
    readonly participantes: number;
}

export default function ProximoJogo({ data, nomeTime1, nomeTime2, fotoTime1, fotoTime2, participantes }: ProximoJogoProps) {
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
        <View className='bg-color-background flex flex-col items-center justify-center l shadow-current shadow-2xl w-full'>
            <View className='bg-brand-primary gap-4 flex flex-col items-center rounded-t-xl justify-center px-4 pb-2 pt-6 w-full'>
                <Text className='text-color-body text-xs font-bold font-urbanist'>Seu próximo jogo</Text>
                <View className='flex flex-row items-center justify-center gap-2'>
                    <Text className='text-color-body text-xs font-bold font-urbanist'>{nomeTime1}</Text>
                    <AntDesign name="smile-circle" size={24} color="black" />
                    <AntDesign name="calendar" size={16} color={"white"} />
                    <AntDesign name="smile-circle" size={24} color="black" />
                    <Text className='text-color-body text-xs font-bold font-urbanist'>{nomeTime2}</Text>
                </View>
            </View>
            <View className='bg-gray-1 flex flex-row items-center justify-center rounded-b-xl gap-2 px-4 pt-2 pb-4 w-full'>
                <Text className='text-center text-white font-urbanist font-semibold'>{resultadoData}</Text>
            </View>
        </View>
    )
}
