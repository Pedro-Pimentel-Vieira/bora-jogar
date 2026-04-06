import { Image, ImageSourcePropType, Text, View } from "react-native";
import { ReactNode } from "react";

interface ItemDetalhePartidaProps {
	titulo: string;
	valor: string;
	icone?: ReactNode;
	iconeImagem?: ImageSourcePropType;
}

export default function ItemDetalhePartida({
	titulo,
	valor,
	icone,
	iconeImagem,
}: ItemDetalhePartidaProps) {
	return (
		<View className="bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl px-4 py-2.5 mb-2">
			<View className="flex-row items-center">
				{iconeImagem ? (
					<Image source={iconeImagem} className="w-[10px] h-[10px]" resizeMode="contain" />
				) : (
					icone
				)}
				<Text className="text-[#9A9A9A] font-urbanist text-xs ml-2">
					{titulo}
				</Text>
			</View>
			<Text className="text-white font-urbanist text-sm mt-1 ml-6">
				{valor}
			</Text>
		</View>
	);
}
