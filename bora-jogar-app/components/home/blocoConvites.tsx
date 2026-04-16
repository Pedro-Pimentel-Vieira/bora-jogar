import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { View, Text, Image } from "react-native";
import HeaderBloco from "./headerBloco";

interface Anexo {
  id: number;
  file_path: string;
  bucket_id: string;
  public_url?: string | null;
  width?: number | null;
  height?: number | null;
  format: string;
  is_public: boolean;
  NO_documento: string;
}

interface TimeInfo {
  ID_time: number;
  NM_time: string;
  NM_patrono?: string;
  cor_uniforme_um?: string;
  cor_uniforme_dois?: string;
  Anexo?: Anexo | null;
  anexo?: Anexo | null;
    Anexo?: Anexo | null;
}

interface ConviteBruto {
  ID_convite: number;
  DT_partida: string;
  local: string;
  aceito: boolean | null;
  ocorreu: boolean;
  ID_time_enviou: number;
  ID_time_recebeu: number;
  time_enviou: TimeInfo;
  time_recebeu: TimeInfo;
    categoriaTimeEnviou?: string | null;
    totalJogadoresTimeEnviou?: number | null;
}

interface BlocoConvitesProps {
  readonly convites: ConviteBruto[];
}

export default function BlocoConvites({ convites }: BlocoConvitesProps) {
    return (
        <View className="w-full min-h-[260px] bg-color-background rounded-xl shadow-current shadow-2xl px-4 pt-4 relative overflow-hidden">
            <HeaderBloco
                tipoBloco="Convites"
                onPress={() => router.push("/(tabs)/convites/page")}
            />

            <View className="mt-4 min-h-[140px] relative">
                {/* Imagem de fundo */}
                <View className="absolute bottom-0 right-0">
                <Image
                    source={require("./../../assets/images/home/bola.png")}
                    style={{
                    position: "absolute",
                    right: -40,
                    bottom: -50,
                    width: 280,
                    height: 200,
                    }}
                    resizeMode="contain"
                />
                </View>

                {/* Conteúdo */}
                <View className="flex flex-col gap-4 mb-6 pr-[95px]">
                {convites.length > 0 ? (
                    convites.slice(0, 3).map((convite) => (
                    <View
                        key={convite.ID_convite}
                        className="items-center flex flex-row gap-2"
                    >
                        {(
                          convite.time_enviou?.Anexo?.public_url ||
                          convite.time_enviou?.anexo?.public_url
                        ) ? (
                        <Image
                            source={{
                              uri:
                                convite.time_enviou?.Anexo?.public_url ??
                                convite.time_enviou?.anexo?.public_url ??
                                "",
                            }}
                            style={{ width: 34, height: 34, borderRadius: 17 }}
                            resizeMode="cover"
                        />
                        ) : (
                        <FontAwesome name="soccer-ball-o" size={34} color="white" />
                        )}

                        <Text
                        className="text-color-body text-base font-normal font-urbanist"
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        style={{ maxWidth: 180 }}
                        >
                        {convite.time_enviou.NM_time}
                        </Text>
                    </View>
                    ))
                ) : (
                    <Text className="text-color-body text-base font-normal font-urbanist">
                    Nenhum convite pendente.
                    </Text>
                )}
                </View>
            </View>
            </View>
    )
}
