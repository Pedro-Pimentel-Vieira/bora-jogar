import Header from "@/components/header";
import { useAuth } from "@/context/authContext";
import api from "@/services/axios";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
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
		aceito?: boolean | null;
		time_enviou?: {
			NM_time?: string;
			Nm_time?: string;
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
					) : notificacaoConvite ? (
						<BlocoNotificacaoConvite notificacao={notificacaoConvite} />
					) : (
						<Text className="text-white/60 font-urbanist text-base">
							Notificação de convite não encontrada.
						</Text>
					)}
				</View>
			</View>
		</SafeAreaView>
	);
}
