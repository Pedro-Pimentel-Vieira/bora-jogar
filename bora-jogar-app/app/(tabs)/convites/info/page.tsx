import BlocoConvite, { ConviteCardData } from "@/components/convites/blocoConvite";
import Header from "@/components/header";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Image, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Notificacao {
	ID_notificacao: number;
	mensagem: string;
	leitura: boolean;
	data_hora: string;
	role: string;
	status?: string | null;
	ID_usuario: number;
	ID_convite?: number | null;
	convite?: {
		ID_convite?: number;
		DT_partida?: string | null;
		local?: string | null;
		aceito?: boolean | null;
		categoriaTimeEnviou?: string | null;
		totalJogadoresTimeEnviou?: number | null;
		time_enviou?: {
			NM_time?: string;
			Nm_time?: string;
			ID_categoria?: number | null;
			Categoria?: {
				ID_categoria?: number;
				categoria?: string | null;
			} | null;
			anexo?: { public_url?: string | null } | null;
			Anexo?: { public_url?: string | null } | null;
			endereco?: {
				cidade?: { cidade?: string | null } | null;
				estado?: { estado?: string | null } | null;
			} | null;
		};
	};
}

interface NotificacoesResponse {
	notificacao_usuario: Notificacao[];
}

function BlocoNotificacaoConvite({ notificacao }: { notificacao: Notificacao }) {
	const dataFormatada = new Date(notificacao.data_hora).toLocaleDateString("pt-BR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
	const horaFormatada = new Date(notificacao.data_hora).toLocaleTimeString("pt-BR", {
		hour: "2-digit",
		minute: "2-digit",
	});

	const nomeTimeConvite = notificacao.convite?.time_enviou?.NM_time ?? notificacao.convite?.time_enviou?.Nm_time ?? "Time não informado";
	const status = notificacao.convite?.aceito === null || typeof notificacao.convite?.aceito === "undefined"
		? "Aguardando Confirmação"
		: notificacao.convite.aceito
			? "Aceito"
			: "Recusado";

	return (
		<View className="bg-[#1FA645] rounded-xl p-4">
			<Text className="text-white font-urbanist font-medium text-base mb-1">
				Convite de Partida
			</Text>
			<Text className="text-white font-urbanist font-medium text-base mb-1">
				{nomeTimeConvite}
			</Text>
			<Text className="text-white/70 font-urbanist text-xs mb-3">
				Recebido em {dataFormatada} às {horaFormatada}
			</Text>
			<View className="bg-white/20 self-start rounded-lg px-3 py-1">
				<Text className="text-white font-urbanist font-medium text-xs">
					{status}
				</Text>
			</View>
		</View>
	);
}

export default function TelaInfoConvite() {
	const { user } = useAuth();
	const { team, fetchTeamResumo } = useTeam();
	const { notificacao, idNotificacao, ID_notificacao, idConvite, ID_convite } = useLocalSearchParams<{
		notificacao?: string;
		idNotificacao?: string;
		ID_notificacao?: string;
		idConvite?: string;
		ID_convite?: string;
	}>();

	const [loading, setLoading] = useState(false);
	const [notificacaoConvite, setNotificacaoConvite] = useState<Notificacao | null>(null);

	const notificacaoDoParametro = useMemo(() => {
		if (!notificacao) return null;

		try {
			return JSON.parse(notificacao) as Notificacao;
		} catch {
			return null;
		}
	}, [notificacao]);

	const idConviteNumerico = useMemo(() => {
		const id = Number(idConvite ?? ID_convite);
		return Number.isNaN(id) ? null : id;
	}, [idConvite, ID_convite]);

	const conviteDoResumo = useMemo(() => {
		if (!team?.convitesPendentes?.length || !idConviteNumerico) return null;

		return team.convitesPendentes.find((item) => item.ID_convite === idConviteNumerico) ?? null;
	}, [team?.convitesPendentes, idConviteNumerico]);

	const conviteParaExibir = useMemo<ConviteCardData | null>(() => {
		if (conviteDoResumo) {
			return conviteDoResumo as ConviteCardData;
		}

		if (!notificacaoConvite) return null;

		const idConviteRecebido = Number(idConvite ?? ID_convite);
		const idConviteFinal =
			notificacaoConvite.ID_convite ??
			notificacaoConvite.convite?.ID_convite ??
			(Number.isNaN(idConviteRecebido) ? null : idConviteRecebido);

		if (!idConviteFinal) return null;

		return {
			ID_convite: idConviteFinal,
			DT_partida: notificacaoConvite.convite?.DT_partida,
			local: notificacaoConvite.convite?.local,
			time_enviou: notificacaoConvite.convite?.time_enviou,
			categoriaTimeEnviou:
				notificacaoConvite.convite?.categoriaTimeEnviou ??
				notificacaoConvite.convite?.time_enviou?.Categoria?.categoria,
			totalJogadoresTimeEnviou: notificacaoConvite.convite?.totalJogadoresTimeEnviou,
		};
	}, [conviteDoResumo, notificacaoConvite, idConvite, ID_convite]);

	useEffect(() => {
		if (user?.ID_usuario && !team) {
			fetchTeamResumo(user.ID_usuario);
		}
	}, [user?.ID_usuario, team, fetchTeamResumo]);

	useEffect(() => {
		async function carregarNotificacao() {
			if (notificacaoDoParametro) {
				setNotificacaoConvite(notificacaoDoParametro);
				return;
			}

			if (!user?.ID_usuario) return;

			setLoading(true);
			try {
				const response = await api.get<NotificacoesResponse | Notificacao[]>(`/notificacao/usuario/${user.ID_usuario}`);
				const data = Array.isArray(response.data)
					? response.data
					: response.data?.notificacao_usuario ?? [];

				const idConviteRecebido = Number(idConvite ?? ID_convite);
				const idRecebido = Number(idNotificacao ?? ID_notificacao);
				const conviteEncontrado = !Number.isNaN(idConviteRecebido)
					? data.find((item) => item.role?.toLowerCase() === "convite" && item.ID_convite === idConviteRecebido)
					: !Number.isNaN(idRecebido)
						? data.find((item) => item.ID_notificacao === idRecebido)
						: data.find((item) => item.role?.toLowerCase() === "convite");

				setNotificacaoConvite(conviteEncontrado ?? null);
			} catch (error) {
				console.error("Erro ao carregar notificação do convite:", error);
				setNotificacaoConvite(null);
			} finally {
				setLoading(false);
			}
		}

		carregarNotificacao();
	}, [user?.ID_usuario, notificacaoDoParametro, idNotificacao, ID_notificacao, idConvite, ID_convite]);

	return (
		<SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
			<View className="flex-1 bg-[#333333]">
				<Header titulo="Convites" mostrarVoltar />

				<View className="px-4 pt-4">
					{loading ? (
						<Text className="text-white/60 font-urbanist text-base">Carregando...</Text>
					) : notificacaoConvite || conviteParaExibir ? (
						<>
							{notificacaoConvite && <BlocoNotificacaoConvite notificacao={notificacaoConvite} />}
							{conviteParaExibir && (
								<View className={notificacaoConvite ? "mt-4" : undefined}>
									<BlocoConvite
										convite={conviteParaExibir}
										clicavel={false}
										mostrarBotaoInfo={false}
									/>
								</View>
							)}
						</>
					) : (
						<Text className="text-white/60 font-urbanist text-base">
							Notificação de convite não encontrada.
						</Text>
					)}

					<View className="items-center mt-3">
						<View className="bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl  h-[60px] w-[228px] items-center justify-center overflow-hidden">
							<View className="flex-row items-center justify-center h-full">
								<Image
									source={require("../../../../assets/images/zap.png")}
									className="w-6 h-6 rounded-full self-center"
									resizeMode="contain"
								/>
								<Text numberOfLines={1} className="text-[#E8E8E8] font-urbanist font-medium text-[18px] leading-[22px]">
									Fale com o time
								</Text>
							</View>
						</View>
					</View>
				</View>
			</View>
		</SafeAreaView>
	);
}
