import { AntDesign } from "@expo/vector-icons";
import React from "react";
import { View, Text, Touchable, TouchableOpacity, Image } from "react-native";
import { router } from "expo-router";

interface ProximoJogoProps {
    readonly data: string;
    readonly nomeTime1: string;
    readonly nomeTime2: string;
    readonly fotoTime1?: string;
    readonly fotoTime2?: string;
    readonly participantes: number;
    readonly golsTimeUm: number;
    readonly golsTimeDois: number;
    readonly ID_partida?: number;
    readonly verMais?: () => void;
}

function EscudoTime({
  nome,
  foto,
}: {
  readonly nome: string;
  readonly foto?: string;
}) {
  if (foto) {
    return (
      <Image
        source={{ uri: foto }}
        style={{ width: 28, height: 28, borderRadius: 14 }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View className="w-7 h-7 rounded-full bg-white items-center justify-center">
      <Text className="text-black font-bold text-xs">
        {nome.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}


export default function UltimoJogo({ data, nomeTime1, nomeTime2, fotoTime1, fotoTime2, participantes, golsTimeUm, golsTimeDois, ID_partida, verMais }: ProximoJogoProps) {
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
        <View className='bg-color-background flex flex-col items-center justify-center w-full shadow-color-background shadow-xl rounded-xl'>
            <View className="gap-4 flex flex-col items-center justify-center px-4 pb-4 pt-6 w-full">
                <View className="flex flex-row items-center justify-center w-full">
                    <View
                        style={{ width: 110 }}
                        className="flex flex-row items-center justify-end gap-2"
                    >
                        <Text
                        className="text-color-body text-md font-bold font-urbanist text-right"
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        style={{ maxWidth: 72 }}
                        >
                        {nomeTime1}
                        </Text>
                        <EscudoTime nome={nomeTime1} foto={fotoTime1} />
                        <Text className="text-color-body text-md font-bold font-urbanist text-right mr-2">
                            {golsTimeUm}
                        </Text>
                    </View>

                    <View>
                        <Text className="text-color-body text-md font-bold font-urbanist">
                                X
                        </Text>
                    </View>

                <View
                    style={{ width: 110 }}
                    className="flex flex-row items-center justify-start gap-2 ml-2"
                >
                    <Text className="text-color-body text-md font-bold font-urbanist text-right mr-2">
                            {golsTimeDois}
                    </Text>
                    <EscudoTime nome={nomeTime2} foto={fotoTime2} />
                    <Text
                    className="text-color-body text-md font-bold font-urbanist text-left"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={{ maxWidth: 72 }}
                    >
                    {nomeTime2}
                    </Text>
                </View>
            </View>
        </View>

        <View className="border border-gray-1 w-full" />

            <View className="flex flex-row items-center justify-between px-4 pt-3 pb-4 w-full">
                <Text
                className="text-white font-urbanist text-xs  flex-1 mr-3"
                numberOfLines={1}
                ellipsizeMode="tail"
                >
                {resultadoData}
                </Text>

                <TouchableOpacity onPress={() => {
                  if (ID_partida) {
                    router.push(`/(tabs)/detalhes_partida/${ID_partida}`);
                  } else if (verMais) {
                    verMais();
                  }
                }}>
                <Text className="text-xs font-urbanist text-brand-primary">
                    Ver detalhes
                </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
