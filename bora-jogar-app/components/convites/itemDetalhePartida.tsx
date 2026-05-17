import { Image, ImageSourcePropType, Text, View } from "react-native";
import { ReactNode } from "react";

interface ItemDetalhePartidaProps {
	titulo: string;
	valor: string;
	icone?: ReactNode;
	iconeImagem?: ImageSourcePropType;
	editado?: boolean;
}

export default function ItemDetalhePartida({
	titulo,
	valor,
	icone,
	iconeImagem,
	editado = false,
}: ItemDetalhePartidaProps) {
	return (
		<View
			className="rounded-xl px-4 py-2.5 mb-2"
			style={{
				backgroundColor: "#3A3A3A",
				borderWidth: 1,
				borderColor: editado ? "#F59E0B" : "#4A4A4A",
			}}
		>
			<View className="flex-row items-center justify-between">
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
				{editado && (
					<View style={{ flexDirection: "row", alignItems: "center" }}>
						<View
							style={{
								width: 6,
								height: 6,
								borderRadius: 3,
								backgroundColor: "#F59E0B",
								marginRight: 4,
							}}
						/>
						<Text
							style={{ color: "#F59E0B" }}
							className="font-urbanist text-[10px] font-semibold uppercase"
						>
							Editado
						</Text>
					</View>
				)}
			</View>
			<Text className="text-white font-urbanist text-sm mt-1 ml-6">
				{valor}
			</Text>
		</View>
	);
}
