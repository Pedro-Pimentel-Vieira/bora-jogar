import BlocoConvite, { ConviteCardData } from "@/components/convites/blocoConvite";
import Header from "@/components/header";
import UltimoJogo from "@/components/home/ultimoJogo";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TelaConvites() {
	const { user } = useAuth();
	const { team, fetchTeamResumo } = useTeam();
	const [refreshing, setRefreshing] = useState(false);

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

	async function onRefresh() {
		if (!user?.ID_usuario) return;
		setRefreshing(true);
		try {
			await fetchTeamResumo(user.ID_usuario);
		} finally {
			setRefreshing(false);
		}
	}

	const convitesPendentes = team?.convitesPendentes ?? [];

	const ultimosJogos = [
		...(team?.ultimasPartidasCasa ?? []),
		...(team?.ultimasPartidasFora ?? []),
	]
		.sort(
			(a, b) =>
				new Date(b.convite?.DT_partida ?? 0).getTime() - new Date(a.convite?.DT_partida ?? 0).getTime()
		)
		.slice(0, 2);

	return (
		<SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
			<View className="flex-1 bg-[#333333]">
				<Header titulo="Convites" mostrarVoltar />

				<ScrollView
					className="flex-1 px-4 pt-3"
					showsVerticalScrollIndicator={false}
					contentContainerStyle={{ paddingBottom: 100 }}
					refreshControl={
						<RefreshControl
							refreshing={refreshing}
							onRefresh={onRefresh}
							tintColor="#16a34a"
							colors={["#16a34a"]}
						/>
					}
				>
					{convitesPendentes.length > 0 ? (
						convitesPendentes.map((convite) => (
							<BlocoConvite
								key={convite.ID_convite}
								convite={convite as ConviteCardData}
								onPress={() =>
									router.push({
										pathname: "/(tabs)/convites/info/page",
										params: {
											idConvite: String(convite.ID_convite),
										},
									})
								}
							/>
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
										data={partida.convite?.DT_partida ?? ""}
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
									onPress={() =>
										router.push({
											pathname: "/(tabs)/ultimosJogos/page",
											params: team?.ID_time
												? { idTime: String(team.ID_time) }
												: undefined,
										})
									}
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
