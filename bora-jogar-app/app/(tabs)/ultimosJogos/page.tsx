import Header from "@/components/header";
import UltimoJogo from "@/components/home/ultimoJogo";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { useEffect, useMemo } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TelaUltimosJogos() {
	const { user } = useAuth();
	const { team, loading, fetchTeamResumo } = useTeam();

	useEffect(() => {
		if (user?.ID_usuario && !team) {
			fetchTeamResumo(user.ID_usuario);
		}
	}, [user?.ID_usuario, team, fetchTeamResumo]);

	const obterFotoTime = (time: {
		anexo?: { public_url?: string | null } | null;
		Anexo?: { public_url?: string | null } | null;
	}) => time.anexo?.public_url ?? time.Anexo?.public_url ?? undefined;

	const jogos = useMemo(
		() =>
			[
				...(team?.ultimasPartidasCasa ?? []),
				...(team?.ultimasPartidasFora ?? []),
			].sort(
				(a, b) =>
					new Date(b.convite?.DT_partida ?? 0).getTime() - new Date(a.convite?.DT_partida ?? 0).getTime()
			),
		[team?.ultimasPartidasCasa, team?.ultimasPartidasFora]
	);

	return (
		<SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
			<View className="flex-1 bg-[#333333]">
				<Header titulo="Últimos jogos" mostrarVoltar />

				<ScrollView
					className="flex-1 px-4 pt-3"
					showsVerticalScrollIndicator={false}
					contentContainerStyle={{ paddingBottom: 100 }}
				>
					{loading ? (
						<View className="items-center justify-center py-16">
							<ActivityIndicator size="large" color="#25C552" />
						</View>
					) : jogos.length > 0 ? (
						<View className="gap-4">
							{jogos.map((partida) => (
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
									ID_partida={partida.ID_partida}
								/>
							))}
						</View>
					) : (
						<Text className="text-color-body font-urbanist mt-4">
							Nenhum jogo encontrado.
						</Text>
					)}
				</ScrollView>
			</View>
		</SafeAreaView>
	);
}
