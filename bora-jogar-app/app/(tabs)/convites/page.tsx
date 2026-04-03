import Header from "@/components/header";
import UltimoJogo from "@/components/home/ultimoJogo";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { FontAwesome } from "@expo/vector-icons";
import { router } from "expo-router";
import { Info, MapPin } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
	anexo?: Anexo | null;
	Anexo?: Anexo | null;
	endereco?: {
		cidade?: { cidade?: string | null } | null;
		estado?: { estado?: string | null } | null;
	} | null;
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

function BlocoConvite({ convite }: { convite: ConviteBruto }) {
	const [mostrarInfoPartida, setMostrarInfoPartida] = useState(false);
	const verdeEscuro = "#1E9E43";
	const fotoEquipe =
		convite.time_enviou?.anexo?.public_url ??
		convite.time_enviou?.Anexo?.public_url ??
		"";
	const dataPartida = new Date(convite.DT_partida);
	const dataFormatada = Number.isNaN(dataPartida.getTime())
		? "Data indisponível"
		: dataPartida.toLocaleDateString("pt-BR");
	const horaFormatada = Number.isNaN(dataPartida.getTime())
		? "Horário indisponível"
		: dataPartida.toLocaleTimeString("pt-BR", {
			hour: "2-digit",
			minute: "2-digit",
		});
	const cidade = convite.time_enviou?.endereco?.cidade?.cidade;
	const estado = convite.time_enviou?.endereco?.estado?.estado;
	const localExibicao =
		cidade && estado
			? `${cidade}, ${estado}`
			: cidade || estado || convite.local || "Local não informado";

	return (
		<TouchableOpacity
			activeOpacity={0.9}
			onPress={() =>
				router.push({
					pathname: "/(tabs)/convites/info/page",
					params: {
						idConvite: String(convite.ID_convite),
					},
				})
			}
		>
		<View className="relative bg-[#333333] border border-[#4D4D4D] rounded-2xl p-3 mb-3">
			{mostrarInfoPartida && (
				<View className="absolute top-12 right-2 z-50 pointer-events-none">
					<View className="bg-[#1E9E43] px-3 py-2 rounded-md min-w-[145px]">
						<Text className="text-white font-urbanist text-[11px]">
							{`Data: ${dataFormatada}`}
						</Text>
						<Text className="text-white font-urbanist text-[11px] mt-1">
							{`Horário: ${horaFormatada}`}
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
						{convite.time_enviou?.NM_time ?? "Time não informado"}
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
								{convite.categoriaTimeEnviou || "Categoria não informada"}
							</Text>
						</View>

						<Text className="text-white font-urbanist text-[12px] ml-2">
							{convite.totalJogadoresTimeEnviou ?? 0} jogadores
						</Text>
					</View>
				</View>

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
			</View>
		</View>
		</TouchableOpacity>
	);
}

export default function TelaConvites() {
	const { user } = useAuth();
	const { team, fetchTeamResumo } = useTeam();

	const obterFotoTime = (time: {
		anexo?: { public_url?: string | null } | null;
		Anexo?: { public_url?: string | null } | null;
	}) => {
		const anexoMaiusculo = time.Anexo;
		return time.anexo?.public_url ?? anexoMaiusculo?.public_url ?? undefined;
	};

	useEffect(() => {
		if (user?.ID_usuario && !team) {
			fetchTeamResumo(user.ID_usuario);
		}
	}, [user?.ID_usuario, team, fetchTeamResumo]);

	const convitesPendentes = team?.convitesPendentes ?? [];

	const ultimosJogos = [
		...(team?.ultimasPartidasCasa ?? []),
		...(team?.ultimasPartidasFora ?? []),
	]
		.sort(
			(a, b) =>
				new Date(b.DT_partida).getTime() - new Date(a.DT_partida).getTime()
		)
		.slice(0, 2);

	return (
		<SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
			<View className="flex-1 bg-[#333333]">
				<Header titulo="Convites" mostrarVoltar />

				<ScrollView
					className="flex-1 px-4 pt-3"
					showsVerticalScrollIndicator={false}
					contentContainerStyle={{ paddingBottom: 20 }}
				>
					{convitesPendentes.length > 0 ? (
						convitesPendentes.map((convite) => (
							<BlocoConvite key={convite.ID_convite} convite={convite} />
						))
					) : (
						<Text className="text-color-body font-urbanist mb-4">
							Nenhum convite pendente.
						</Text>
					)}

					<Text className="text-color-body font-urbanist font-bold text-xl mt-4">
						Últimos jogos
					</Text>

					<View className="mt-4 gap-4">
						{ultimosJogos.length > 0 ? (
							<>
								{ultimosJogos.map((partida) => (
									<UltimoJogo
										key={partida.ID_partida}
										data={partida.DT_partida}
										nomeTime1={partida.time_um.NM_time}
										nomeTime2={partida.time_dois.NM_time}
										fotoTime1={obterFotoTime(partida.time_um)}
										fotoTime2={obterFotoTime(partida.time_dois)}
										participantes={12}
										golsTimeUm={partida.gols_time_um}
										golsTimeDois={partida.gols_time_dois}
										verMais={() => {}}
									/>
								))}

								<TouchableOpacity
									className="bg-[#333333] border border-[#1E9E43] rounded-3xl py-3 items-center"
									onPress={() => {}}
								>
									<Text className="text-white font-urbanist text-[15px]">
										Visualizar todos
									</Text>
								</TouchableOpacity>
							</>
						) : (
							<Text className="text-color-body font-urbanist">
								Nenhum jogo encontrado.
							</Text>
						)}
					</View>
				</ScrollView>
			</View>
		</SafeAreaView>
	);
}
