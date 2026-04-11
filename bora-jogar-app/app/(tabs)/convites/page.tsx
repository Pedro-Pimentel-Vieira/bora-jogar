import Header from "@/components/header";
import UltimoJogo from "@/components/home/ultimoJogo";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { Info, MapPin } from "lucide-react-native";
import { useEffect } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Convite {
	id: number;
	nomeEquipe: string;
	cidade: string;
	estado: string;
	categoria: "Iniciante" | "Intermediario" | "Avancado";
	quantidadeJogadores: number;
	fotoEquipe: string;
}

const convitesTeste: Convite[] = [
	{
		id: 1,
		nomeEquipe: "Uniao FC",
		cidade: "Sorocaba",
		estado: "SP",
		categoria: "Intermediario",
		quantidadeJogadores: 9,
		fotoEquipe:
			"https://images.unsplash.com/photo-1526232761682-d26e03ac148e?auto=format&fit=crop&w=200&q=80",
	},
	{
		id: 2,
		nomeEquipe: "Real da Vila",
		cidade: "Campinas",
		estado: "SP",
		categoria: "Avancado",
		quantidadeJogadores: 11,
		fotoEquipe:
			"https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=200&q=80",
	},
	{
		id: 3,
		nomeEquipe: "Bola de Ouro",
		cidade: "Curitiba",
		estado: "PR",
		categoria: "Intermediario",
		quantidadeJogadores: 8,
		fotoEquipe:
			"https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=200&q=80",
	},
];

function BlocoConvite({ convite }: { convite: Convite }) {
	const verdeEscuro = "#1E9E43";

	return (
		<View className="bg-[#333333] border border-[#4D4D4D] rounded-2xl p-3 mb-3">
			<View className="flex-row items-center">
				<Image
					source={{ uri: convite.fotoEquipe }}
					className="w-[50px] h-[50px] rounded-full"
					resizeMode="cover"
				/>

				<View className="flex-1 ml-3">
					<Text className="text-white font-urbanist text-[17px]">
						{convite.nomeEquipe}
					</Text>

					<View className="flex-row items-center mt-1">
						<MapPin size={13} color={verdeEscuro} />
						<Text className="text-white/70 font-urbanist text-[13px] ml-1">
							{convite.cidade}, {convite.estado}
						</Text>
					</View>

					<View className="flex-row items-center mt-2">
						<View className="rounded-md px-2 py-1" style={{ backgroundColor: verdeEscuro }}>
							<Text className="text-white font-urbanist text-[12px]">
								{convite.categoria}
							</Text>
						</View>

						<Text className="text-white font-urbanist text-[12px] ml-2">
							{convite.quantidadeJogadores} jogadores
						</Text>
					</View>
				</View>

				<View className="self-start pl-2">
					<Info size={18} color={verdeEscuro} />
				</View>
			</View>
		</View>
	);
}

export default function TelaConvites() {
	const { user } = useAuth();
	const { team, fetchTeamResumo } = useTeam();

	useEffect(() => {
		if (user?.ID_usuario) {
			fetchTeamResumo(user.ID_usuario);
		}
	}, [user?.ID_usuario, fetchTeamResumo]);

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
					{convitesTeste.map((convite) => (
						<BlocoConvite key={convite.id} convite={convite} />
					))}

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
										fotoTime1={partida.time_um.Anexo?.public_url ?? undefined}
										fotoTime2={partida.time_dois.Anexo?.public_url ?? undefined}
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
