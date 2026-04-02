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
    console.log("CONVITES BLOCO:", JSON.stringify(convites, null, 2));
    return (
        <View className='w-full h-min-[260px] bg-color-background rounded-xl shadow-current shadow-2xl px-4 pt-4'>
            {/* Header */}
            <HeaderBloco
                tipoBloco="Convites"
                onPress={() => router.push("/(tabs)/convites/page")}
            />

            {/* Imagem posicionada */}
            <View className='min-h-[120px] mt-4'>
                {/* Imagem do background */}
                <View className='absolute bottom-0 right-0' pointerEvents="none">
                    <Image 
                        source={require('./../../assets/images/home/bola.png')} // Your image
                        className='w-[140px] h-[140px]'
                        resizeMode="contain"
                    />
                </View>
                

                {/* Conteúdo */}
                <View className='flex flex-col gap-4 mb-6'>
                    {convites.length > 0 ? (
                        convites.slice(0, 3).map((convite) => {
                            const fotoTimeEnviou =
                                convite.time_enviou?.anexo?.public_url ??
                                convite.time_enviou?.Anexo?.public_url;

                            return (
                                <View
                                    key={convite.ID_convite}
                                    className="items-center flex flex-row gap-2"
                                >
                                    {fotoTimeEnviou ? (
                                        <Image
                                            source={{ uri: fotoTimeEnviou }}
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
                            );
                        })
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