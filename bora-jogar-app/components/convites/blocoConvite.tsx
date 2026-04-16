import { FontAwesome } from "@expo/vector-icons";
import { Info, MapPin } from "lucide-react-native";
import { useState } from "react";
import { Image, Text, TouchableOpacity, View } from "react-native";

interface Anexo {
	public_url?: string | null;
}

interface TimeInfo {
	ID_time?: number;
	NM_time?: string;
	Nm_time?: string;
	ID_categoria?: number | null;
	Categoria?: {
		ID_categoria?: number;
		categoria?: string | null;
	} | null;
	anexo?: Anexo | null;
	Anexo?: Anexo | null;
	endereco?: {
		cidade?: { cidade?: string | null } | null;
		estado?: { estado?: string | null } | null;
	} | null;
	usuario?: {
		telefone?: string | null;
	} | null;
}

export interface ConviteCardData {
	ID_convite: number;
	DT_partida?: string | null;
	local?: string | null;
	modalidade?: {
		modalidade?: string | null;
	} | null;
	time_enviou?: TimeInfo | null;
	categoriaTimeEnviou?: string | null;
	totalJogadoresTimeEnviou?: number | null;
}

interface BlocoConviteProps {
	convite: ConviteCardData;
	onPress?: () => void;
	clicavel?: boolean;
	mostrarBotaoInfo?: boolean;
}

export default function BlocoConvite({
	convite,
	onPress,
	clicavel = true,
	mostrarBotaoInfo = true,
}: BlocoConviteProps) {
	const [mostrarInfoPartida, setMostrarInfoPartida] = useState(false);
	const verdeEscuro = "#1E9E43";
	const fotoEquipe =
		convite.time_enviou?.anexo?.public_url ??
		convite.time_enviou?.Anexo?.public_url ??
		"";
	const dataPartida = convite.DT_partida ? new Date(convite.DT_partida) : null;
	const dataValida = dataPartida && !Number.isNaN(dataPartida.getTime());
	const dataFormatada = dataValida
		? dataPartida.toLocaleDateString("pt-BR")
		: "Data indisponivel";
	const horaFormatada = dataValida
		? dataPartida.toLocaleTimeString("pt-BR", {
			hour: "2-digit",
			minute: "2-digit",
		})
		: "Horario indisponivel";
	const cidade = convite.time_enviou?.endereco?.cidade?.cidade;
	const estado = convite.time_enviou?.endereco?.estado?.estado;
	const localExibicao =
		cidade && estado
			? `${cidade}, ${estado}`
			: cidade || estado || convite.local || "Local nao informado";
	const nomeTime =
		convite.time_enviou?.NM_time ??
		convite.time_enviou?.Nm_time ??
		"Time nao informado";
	const categoriaExibicao =
		convite.categoriaTimeEnviou ??
		convite.time_enviou?.Categoria?.categoria ??
		"Categoria nao informada";
	const podeClicar = clicavel && typeof onPress === "function";

	const conteudo = (
		<View className="relative bg-[#333333] border border-[#4D4D4D] rounded-2xl p-3 mb-3">
			{mostrarBotaoInfo && mostrarInfoPartida && (
				<View className="absolute top-12 right-2 z-50 pointer-events-none">
					<View className="bg-[#1E9E43] px-3 py-2 rounded-md min-w-[145px]">
						<Text className="text-white font-urbanist text-[11px]">
							{`Data: ${dataFormatada}`}
						</Text>
						<Text className="text-white font-urbanist text-[11px] mt-1">
							{`Horario: ${horaFormatada}`}
						</Text>
					</View>
				</View>
			)}

			<View className="flex-row items-center">
				{fotoEquipe ? (
					<Image
						source={{ uri: fotoEquipe }}
						className="w-[50px] h-[50px] rounded-full"
						resizeMode="cover"
					/>
				) : (
					<View className="w-[50px] h-[50px] rounded-full items-center justify-center bg-[#4D4D4D]">
						<FontAwesome name="soccer-ball-o" size={20} color="white" />
					</View>
				)}

				<View className="flex-1 ml-3">
					<Text className="text-white font-urbanist text-[17px]">
						{nomeTime}
					</Text>

					<View className="flex-row items-center mt-1">
						<MapPin size={13} color={verdeEscuro} />
						<Text className="text-white/70 font-urbanist text-[13px] ml-1">
							{localExibicao}
						</Text>
					</View>

					<View className="flex-row items-center mt-2">
						<View className="rounded-md px-2 py-1" style={{ backgroundColor: verdeEscuro }}>
							<Text className="text-white font-urbanist text-[12px]">
								{categoriaExibicao}
							</Text>
						</View>

						<Text className="text-white font-urbanist text-[12px] ml-2">
							{convite.totalJogadoresTimeEnviou ?? 0} jogadores
						</Text>
					</View>
				</View>

				{mostrarBotaoInfo && (
					<View className="self-start pl-2">
						<TouchableOpacity
							className="w-8 h-8 items-center justify-center"
							hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
							onPress={(event) => {
								event.stopPropagation();
								setMostrarInfoPartida((valorAtual) => !valorAtual);
							}}
						>
							<Info size={18} color={verdeEscuro} />
						</TouchableOpacity>
					</View>
				)}
			</View>
		</View>
	);

	if (podeClicar) {
		return (
			<TouchableOpacity activeOpacity={0.9} onPress={onPress}>
				{conteudo}
			</TouchableOpacity>
		);
	}

	return conteudo;
}
