import React from "react";
import { Image, Platform, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { User, Heart, MapPin } from "lucide-react-native";
import { useTheme } from "@/context/themeContext";

interface CardProps {
    fotoTime?: string;
    nomeTime?: string;
    localizacao?: string;
    categoria?: string;
    jogadores?: string;
    favorito?: boolean;
    onPressFavorito?: () => void;
    onPress?: () => void;
}

export default function CardTime({
    fotoTime ="",
    nomeTime ="",
    localizacao = "",
    categoria = "",
    jogadores ="",
    favorito = false,
    onPressFavorito,
    onPress, 
}: CardProps) {
    const { brandColor } = useTheme();

    return(
        <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
        <View className="flex flex-row items-center w-full gap-4 p-2">
            <View className="w-[48px] h-[48px] rounded-full bg-white overflow-hidden items-center justify-center">
                {fotoTime ? (
                <Image
                    source={{ uri: fotoTime }}
                    style={{ width: 48, height: 48 }}
                    resizeMode="cover"
                />
                ) : (
                <User size={22} color="#222" />
                )}
            </View>
            <View className="flex-1 flex-row justify-between items-center">
                <View className="flex flex-col gap-1 flex-1 mr-3">
                    <Text className="text-color-body font-urbanist text-lg" 
                    numberOfLines={1}
                    ellipsizeMode="tail">
                        {nomeTime}
                    </Text>
                    <View className="flex flex-row gap-1 -ml-0.5 items-center mb-1">
                        <MapPin color={brandColor} size={18} />
                        <Text className="text-color-body font-urbanist">
                            {localizacao}
                        </Text>
                    </View>
                    <View className="flex flex-row gap-1 -ml-0.5 items-center">
                        <View
                            className="rounded-full py-1 px-2"
                            style={{ backgroundColor: brandColor }}
                        >
                            <Text className="text-color-body font-urbanist text-sm">
                                {categoria}
                            </Text>
                        </View>
                        <Text className="text-color-body font-urbanist text-sm" numberOfLines={1} ellipsizeMode="tail">
                            {jogadores}
                        </Text>
                    </View>
                </View>
                <TouchableOpacity
                    onPress={onPressFavorito}
                    className="rounded-full py-3 px-3"
                    style={{ backgroundColor: brandColor }}
                    activeOpacity={0.9}
                    >
                    <Heart
                        size={18}
                        color={favorito ? "#EDEDED" : "#EDEDED"}
                        fill={favorito ? "#EDEDED" : "transparent"}
                    />
                </TouchableOpacity>
            </View>
        </View>
        </TouchableOpacity>
    );
}
