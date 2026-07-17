import React from "react";
import { View, Text, Image, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

export interface JogadorData {
	ID_jogador: number;
	NM_jogador: string;
	sobrenome: string;
	posicao?: string | null;
	foto?: string | null;
}

interface BlocoJogadorProps {
	jogador: JogadorData;
	onPress?: () => void;
	onDelete?: () => void;
}

export default function BlocoJogador({ jogador, onPress, onDelete }: BlocoJogadorProps) {
	return (
		<TouchableOpacity
			onPress={onPress}
			disabled={!onPress}
			activeOpacity={onPress ? 0.7 : 1}
			className="bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl px-4 py-3 mb-2 flex-row items-center"
		>
			{jogador.foto ? (
				<Image
					source={{ uri: jogador.foto }}
					className="w-12 h-12 rounded-full mr-3"
					resizeMode="cover"
				/>
			) : (
				<View className="w-12 h-12 rounded-full bg-[#2A2A2A] items-center justify-center mr-3 border border-[#4A4A4A]">
					<Ionicons name="person" size={24} color="#888" />
				</View>
			)}

			<View className="flex-1 justify-center">
				<Text className="text-white font-urbanist  text-base" numberOfLines={1}>
					{jogador.NM_jogador} {jogador.sobrenome}
				</Text>
				{jogador.posicao && (
					<Text className="text-white/60 font-urbanist text-xs mt-0.5" numberOfLines={1}>
						{jogador.posicao}
					</Text>
				)}
			</View>

			{onDelete && (
				<TouchableOpacity
					onPress={onDelete}
					hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
					accessibilityRole="button"
					accessibilityLabel="Remover jogador do time"
					className="ml-2 pl-2"
				>
					<MaterialIcons name="delete" size={22} color="#EC6A5F" />
				</TouchableOpacity>
			)}
		</TouchableOpacity>
	);
}
