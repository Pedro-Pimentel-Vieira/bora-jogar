import React from "react";
import { Platform, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { User, Heart, MapPin } from "lucide-react-native";

interface CardProps {
    fotoTime?: string;
    nomeTime?: string;
    localizacao?: string;
    categoria?: string;
    jogadores?: string;
    favorito?: boolean;
    onPressFavorito?: () => void;
}

export default function CardTime({
    fotoTime ="",
    nomeTime ="",
    localizacao = "",
    categoria = "",
    jogadores ="",
    favorito = false,
    onPressFavorito, 
}: CardProps) {
    return(
        <View className="flex flex-row items-center w-full gap-4 p-4">
            <View className="rounded-full bg-white py-3 px-3">
                <User size={22} />
            </View>
            <View className="flex-1 flex-row justify-between items-center">
                <View className="flex flex-col gap-1">
                    <Text className="text-color-body font-urbanist text-lg">
                        {nomeTime}
                    </Text>
                    <View className="flex flex-row gap-1 -ml-0.5 items-center mb-1">
                        <MapPin color="#25C552" size={18} />
                        <Text className="text-color-body font-urbanist ">
                            {localizacao}
                        </Text>
                    </View>
                    <View className="flex flex-row gap-1 -ml-0.5 items-center">
                        <View className="bg-[#196830] rounded-full py-1 px-2">
                            <Text className="text-color-body font-urbanist text-sm">
                                {categoria}
                            </Text>
                        </View>
                        <Text className="text-color-body font-urbanist text-sm">
                            {jogadores}
                        </Text>
                    </View>
                </View>
                <TouchableOpacity
                    onPress={onPressFavorito}
                    className="rounded-full bg-brand-primary py-3 px-3"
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
    );
}