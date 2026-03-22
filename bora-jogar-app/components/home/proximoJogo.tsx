import { AntDesign } from "@expo/vector-icons";
import React from "react";
import { View, Text, Image } from "react-native";
import { CalendarDays } from "lucide-react-native";

interface ProximoJogoProps {
    readonly data: string;
    readonly nomeTime1: string;
    readonly nomeTime2: string;
    readonly fotoTime1?: string;
    readonly fotoTime2?: string;
    readonly participantes: number;
    readonly temJogo?: boolean;
}

function EscudoTime({
  nome,
  foto,
}: {
  readonly nome?: string;
  readonly foto?: string;
}) {
  if (foto) {
    return (
      <Image
        source={{ uri: foto }}
        style={{ width: 32, height: 32, borderRadius: 16 }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View className="w-8 h-8 rounded-full bg-white items-center justify-center">
      <Text className="text-black font-bold text-xs">
        {nome?.charAt(0).toUpperCase() ?? "T"}
      </Text>
    </View>
  );
}

export default function ProximoJogo({ data, nomeTime1, nomeTime2, fotoTime1, fotoTime2, participantes, temJogo = true }: ProximoJogoProps) {

    if (!temJogo || !data || !nomeTime1 || !nomeTime2) {
        return (
        <View className="bg-color-background flex flex-col items-center justify-center shadow-current shadow-2xl w-full rounded-xl">
            <View className="bg-brand-primary gap-4 flex flex-col items-center rounded-t-xl justify-center px-4 pb-2 pt-6 w-full">
            <View className="flex flex-row items-center justify-center gap-2">
                <CalendarDays size={18} color={"white"} />
                <Text className="text-color-body text-sm font-bold font-urbanist">
                Nenhum jogo marcado
                </Text>
            </View>
            </View>

            <View className="bg-gray-1 flex flex-row items-center justify-center rounded-b-xl gap-2 px-4 pt-3 pb-4 w-full">
            <Text className="text-center text-white font-urbanist font-semibold">
                Assim que uma partida for agendada, ela aparecerá aqui.
            </Text>
            </View>
        </View>
        );
    }

    // Formata a data para o formato "dd/mm/yyyy"
    const date = new Date(data);

    // Formata a data como "11 mar" (dia e mês)
    const optionsDate: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" as const };
    const formattedDate = date.toLocaleDateString('pt-BR', optionsDate).replace('.', '').toLowerCase();

    // Formata a hora de início e fim
    const optionsTime: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hour12: false };
    const startTimeStr = date.toLocaleTimeString('pt-BR', optionsTime);

    // Final formatted string
    const resultadoData = `${formattedDate} · ${startTimeStr} · ${participantes} participantes`;

    return (
        <View className='bg-color-background flex flex-col items-center justify-center l shadow-current shadow-2xl w-full'>
            <View className='bg-brand-primary gap-4 flex flex-col items-center rounded-t-xl justify-center px-4 pb-4 pt-4 w-full'>
                <Text className='text-color-body text-sm font-bold font-urbanist'>Seu próximo jogo</Text>
                <View className="flex flex-row items-center justify-center w-full px-3">
                    <View className="flex-1 items-center flex flex-row-reverse gap-2">
                        <EscudoTime nome={nomeTime1} foto={fotoTime1} />
                        <Text className='text-color-body text-sm font-bold font-urbanist'
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            style={{ maxWidth: 90 }}
                        >
                            {nomeTime1}
                        </Text>
                    </View>

                    <View className="px-3 items-center justify-center">
                        <CalendarDays size={16} color={"white"} />
                    </View>

                    <View className="flex-1 items-center flex flex-row gap-2">
                        <EscudoTime nome={nomeTime2} foto={fotoTime2} />
                        <Text className='text-color-body text-sm font-bold font-urbanist'
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            style={{ maxWidth: 90 }}
                        >
                            {nomeTime2}
                        </Text>
                    </View>
                </View>
            </View>
            <View className='bg-gray-1 flex flex-row items-center justify-center rounded-b-xl gap-2 px-4 pt-2 pb-4 w-full'>
                <Text className='text-center text-white font-urbanist font-semibold'>{resultadoData}</Text>
            </View>
        </View>
    )
}
