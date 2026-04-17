import BlocoConvite, { ConviteCardData } from "@/components/convites/blocoConvite";
import BlocoJogador, { JogadorData } from "@/components/convites/blocoJogador";
import ItemDetalhePartida from "@/components/convites/itemDetalhePartida";
import Header from "@/components/header";
import CalendarioJogos from "@/components/calendarioJogos";
import SelectInput from "@/components/selectInput";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Octicons from "@expo/vector-icons/Octicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useLocalSearchParams } from "expo-router";
import { Calendar, Clock, MapPin } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Image, Linking, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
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
			ID_time?: number;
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

interface EstatisticasTime {
	ID_estatistica: number;
	ID_time: number;
	jogos: number;
	vitorias: number;
	derrotas: number;
	gols_pro: number;
	gols_contra: number;
	jogos_sem_sofrer: number;
	jogos_sem_marcar: number;
	cartoes_vermelhos: number;
	cartoes_amarelos: number;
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

function BlocoEstatisticasTime({ estatisticas }: { estatisticas: EstatisticasTime | null }) {
	if (!estatisticas) {
		return (
			<View className="bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl p-4">
				<Text className="text-white/60 font-urbanist text-base text-center">
					Estatísticas não disponíveis
				</Text>
			</View>
		);
	}

	const empates = estatisticas.jogos - estatisticas.vitorias - estatisticas.derrotas;

	const estatisticasData = [
		{ label: "Partidas", value: estatisticas.jogos, icon: <MaterialIcons name="sports" size={24} color="#1E9E43" /> },
		{ label: "Vitórias", value: estatisticas.vitorias, icon: <Octicons name="trophy" size={24} color="#1E9E43" /> },
		{ label: "Empates", value: empates, icon: <MaterialIcons name="polyline" size={24} color="#1E9E43" /> },
		{ label: "Derrotas", value: estatisticas.derrotas, icon: <MaterialCommunityIcons name="thumb-down-outline" size={24} color="#1E9E43" /> },
		{ label: "Gols Marcados", value: estatisticas.gols_pro, icon: <Ionicons name="football-outline" size={24} color="#1E9E43" /> },
		{ label: "Gols Sofridos", value: estatisticas.gols_contra, icon: <MaterialIcons name="scoreboard" size={24} color="#1E9E43" /> },
	];

	return (
		<View className="bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl p-4">
			<View className="flex-col">
				{estatisticasData.map((item, index) => (
					<View key={index} className="flex-row items-center justify-between py-2 mb-2 border-b border-[#4A4A4A]">
						<View className="flex-row items-center">
							{item.icon}
							<Text className="text-white/60 font-urbanist text-base ml-3">
								{item.label}
							</Text>
						</View>
						<Text className="text-white font-urbanist text-lg">
							{item.value}
						</Text>
					</View>
				))}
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
	const [estatisticas, setEstatisticas] = useState<EstatisticasTime | null>(null);
	const [loadingEstatisticas, setLoadingEstatisticas] = useState(false);
	const [jogadores, setJogadores] = useState<JogadorData[]>([]);
	const [loadingJogadores, setLoadingJogadores] = useState(false);

	const [modalEditarVisivel, setModalEditarVisivel] = useState(false);
	const [dataEdicao, setDataEdicao] = useState<string | null>(null);
	const [horaEdicao, setHoraEdicao] = useState("");
	const [minutoEdicao, setMinutoEdicao] = useState("");
	const [modalidadeSelecionada, setModalidadeSelecionada] = useState<string | null>(null);
	const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null);
	const minutoInputRef = useRef<TextInput>(null);

	const opcoesModalidades = [
		{ label: "Futebol de campo", value: "1" },
		{ label: "Futebol de salão", value: "2" },
		{ label: "Futebol 7", value: "3" },
		{ label: "Futebol de terra", value: "4" },
		{ label: "Futebol de areia", value: "5" },
	];

	const opcoesCategorias = [
		{ label: "Sub-13", value: "1" },
		{ label: "Sub-15", value: "2" },
		{ label: "Sub-17", value: "3" },
		{ label: "Adulto", value: "4" },
		{ label: "Infantil", value: "5" },
		{ label: "Feminino", value: "6" },
		{ label: "Veterano", value: "7" },
		{ label: "Juvenil", value: "8" },
	];

	const limparCamposEdicao = () => {
		setDataEdicao(null);
		setHoraEdicao("");
		setMinutoEdicao("");
		setModalidadeSelecionada(null);
		setCategoriaSelecionada(null);
	};

	const tratarMudancaHora = (texto: string) => {
		const apenasDigitos = texto.replace(/\D/g, "").slice(0, 2);
		const valorNumerico = Number(apenasDigitos);

		if (apenasDigitos.length === 2 && valorNumerico > 23) {
			setHoraEdicao("23");
		} else {
			setHoraEdicao(apenasDigitos);
		}

		if (apenasDigitos.length === 2) {
			minutoInputRef.current?.focus();
		}
	};

	const tratarMudancaMinuto = (texto: string) => {
		const apenasDigitos = texto.replace(/\D/g, "").slice(0, 2);
		const valorNumerico = Number(apenasDigitos);

		if (apenasDigitos.length === 2 && valorNumerico > 59) {
			setMinutoEdicao("59");
		} else {
			setMinutoEdicao(apenasDigitos);
		}
	};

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
			modalidade: null,
			time_enviou: notificacaoConvite.convite?.time_enviou,
			categoriaTimeEnviou:
				notificacaoConvite.convite?.categoriaTimeEnviou ??
				notificacaoConvite.convite?.time_enviou?.Categoria?.categoria,
			totalJogadoresTimeEnviou: notificacaoConvite.convite?.totalJogadoresTimeEnviou,
		};
	}, [conviteDoResumo, notificacaoConvite, idConvite, ID_convite]);

	const dataPartida = conviteParaExibir?.DT_partida ? new Date(conviteParaExibir.DT_partida) : null;
	const dataValida = dataPartida && !Number.isNaN(dataPartida.getTime());
	const dataDetalhe = dataValida
		? dataPartida.toLocaleDateString("pt-BR")
		: "Data nao informada";
	const horarioDetalhe = dataValida
		? dataPartida.toLocaleTimeString("pt-BR", {
			hour: "2-digit",
			minute: "2-digit",
		})
		: "Horario nao informado";
	const localDetalhe = conviteParaExibir?.local ?? "Local nao informado";
	const modalidadeDetalhe = conviteParaExibir?.modalidade?.modalidade ?? "Modalidade nao informada";

	const abrirWhatsAppDoTime = async () => {
		const telefoneBruto = conviteParaExibir?.time_enviou?.usuario?.telefone;
		const somenteDigitos = telefoneBruto?.replace(/\D/g, "") ?? "";

		if (!somenteDigitos) {
			Alert.alert("Time sem número", "Este time não possui número de telefone cadastrado.");
			return;
		}

		const telefoneComDDI = somenteDigitos.startsWith("55") ? somenteDigitos : `55${somenteDigitos}`;
		const url = `https://wa.me/${telefoneComDDI}`;

		try {
			await Linking.openURL(url);
		} catch {
			Alert.alert("Erro", "Não foi possível abrir o WhatsApp.");
		}
	};

	const notificacaoParaExibir = useMemo<Notificacao | null>(() => {
		if (notificacaoConvite) return notificacaoConvite;
		if (!conviteParaExibir) return null;

		return {
			ID_notificacao: -1,
			mensagem: "Convite de partida",
			leitura: false,
			data_hora: conviteParaExibir.DT_partida ?? new Date().toISOString(),
			role: "convite",
			status: null,
			ID_usuario: user?.ID_usuario ?? 0,
			ID_convite: conviteParaExibir.ID_convite,
			convite: {
				ID_convite: conviteParaExibir.ID_convite,
				DT_partida: conviteParaExibir.DT_partida,
				local: conviteParaExibir.local,
				aceito: null,
				categoriaTimeEnviou: conviteParaExibir.categoriaTimeEnviou,
				totalJogadoresTimeEnviou: conviteParaExibir.totalJogadoresTimeEnviou,
				time_enviou: conviteParaExibir.time_enviou ?? undefined,
			},
		};
	}, [notificacaoConvite, conviteParaExibir, user?.ID_usuario]);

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

	useEffect(() => {
		async function carregarEstatisticas() {
			// Obter o ID do time que enviou o convite
			const idTime = conviteParaExibir?.time_enviou?.ID_time;
			
			if (!idTime) return;

			setLoadingEstatisticas(true);
			try {
				const response = await api.get<EstatisticasTime>(`/time/estatisticas/${idTime}`);
				setEstatisticas(response.data);
			} catch (error) {
				console.error("Erro ao carregar estatísticas do time:", error);
				setEstatisticas(null);
			} finally {
				setLoadingEstatisticas(false);
			}
		}

		carregarEstatisticas();
	}, [conviteParaExibir?.time_enviou?.ID_time]);

	useEffect(() => {
		async function carregarJogadores() {
			const idTime = conviteParaExibir?.time_enviou?.ID_time;
			
			if (!idTime) return;

			setLoadingJogadores(true);
			try {
				const response = await api.get<JogadorData[]>(`/time/jogadores/${idTime}`);
				setJogadores(response.data || []);
			} catch (error) {
				console.error("Erro ao carregar jogadores do time:", error);
				setJogadores([]);
			} finally {
				setLoadingJogadores(false);
			}
		}

		carregarJogadores();
	}, [conviteParaExibir?.time_enviou?.ID_time]);

	return (
		<SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
			<View className="flex-1 bg-[#333333]">
				<Header titulo="Convites" mostrarVoltar />

				<ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
					<View className="px-4 pt-4 pb-6">
					{loading ? (
						<Text className="text-white/60 font-urbanist text-base">Carregando...</Text>
					) : notificacaoConvite || conviteParaExibir ? (
						<>
							{notificacaoParaExibir && <BlocoNotificacaoConvite notificacao={notificacaoParaExibir} />}
							{conviteParaExibir && (
								<View className={notificacaoParaExibir ? "mt-4" : undefined}>
									<BlocoConvite
										convite={conviteParaExibir}
										clicavel={false}
										mostrarBotaoInfo={false}
									/>
								</View>
							)}

							<View className="items-center mt-2">
						<TouchableOpacity
							activeOpacity={0.8}
							onPress={abrirWhatsAppDoTime}
							className="bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl  h-[60px] w-[228px] items-center justify-center overflow-hidden"
						>
							<View className="flex-row items-center justify-center h-full">
								<Image
									source={require("../../../../assets/images/zap.png")}
									className="w-14 h-14 rounded-full self-center"
									resizeMode="contain"
								/>
								<Text numberOfLines={1} className="text-[#E8E8E8] font-urbanist font-medium text-[18px] leading-[22px] mr-5">
									Fale com o time
								</Text>
							</View>
						</TouchableOpacity>
					</View>

					<View className="mt-5">
						<View
							style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
							className="mb-3"
						>
							<Text className="text-white font-urbanist text-[22px]">
								Detalhes da Partida
							</Text>
							<TouchableOpacity
								onPress={() => setModalEditarVisivel(true)}
								hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
							>
								<Text
									style={{ color: "#1E9E43", textDecorationLine: "underline" }}
									className="font-urbanist text-[16px]"
								>
									Editar
								</Text>
							</TouchableOpacity>
						</View>

						<ItemDetalhePartida
							titulo="Data"
							valor={dataDetalhe}
							icone={<Calendar size={16} color="#1E9E43" />}
						/>
						<ItemDetalhePartida
							titulo="Horario"
							valor={horarioDetalhe}
							icone={<Clock size={16} color="#1E9E43" />}
						/>
						<ItemDetalhePartida
							titulo="Local"
							valor={localDetalhe}
							icone={<MapPin size={16} color="#1E9E43" />}
						/>
						<ItemDetalhePartida
							titulo="Modalidade"
							valor={modalidadeDetalhe}
							icone={<Ionicons name="football-outline" size={16} color="#1E9E43" />}
						/>
					</View>

					{/* Seção de Estatísticas do Time */}
					<View className="mt-6">
						<Text className="text-white font-urbanist text-[22px] mb-3">
							Estatísticas do Time
						</Text>

						{loadingEstatisticas ? (
							<View className="bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl p-4">
								<Text className="text-white/60 font-urbanist text-base text-center">
									Carregando estatísticas...
								</Text>
							</View>
						) : (
							<BlocoEstatisticasTime estatisticas={estatisticas} />
						)}
					</View>

					{/* Seção de Jogadores */}
					<View className="mt-6 mb-8">
						<Text className="text-white font-urbanist text-[22px] mb-3">
							Jogadores
						</Text>

						{loadingJogadores ? (
							<View className="bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl p-4">
								<Text className="text-white/60 font-urbanist text-base text-center">
									Carregando jogadores...
								</Text>
							</View>
						) : !jogadores || jogadores.length === 0 ? (
							<View className="bg-[#3A3A3A] border border-[#4A4A4A] rounded-xl p-4">
								<Text className="text-white/60 font-urbanist text-base text-center">
									Nenhum jogador encontrado
								</Text>
							</View>
						) : (
							<View className="flex-col">
								{jogadores.map((jogador, index) => (
									<BlocoJogador key={jogador.ID_jogador || index} jogador={jogador} />
								))}
							</View>
						)}
					</View>
					</>
				) : (
					<Text className="text-white/60 font-urbanist text-base">
						Notificação de convite não encontrada.
					</Text>
				)}
				</View>
				</ScrollView>

				<Modal
					visible={modalEditarVisivel}
					transparent
					animationType="fade"
					onRequestClose={() => setModalEditarVisivel(false)}
				>
					<View
						style={{
							flex: 1,
							backgroundColor: "rgba(0,0,0,0.5)",
							justifyContent: "center",
							alignItems: "center",
							padding: 20,
						}}
					>
						<ScrollView
							style={{ width: "100%", maxHeight: "95%" }}
							contentContainerStyle={{ alignItems: "center" }}
							showsVerticalScrollIndicator={false}
						>
							<View
								style={{
									backgroundColor: "#333333",
									borderRadius: 12,
									borderWidth: 1,
									borderColor: "#4A4A4A",
									padding: 20,
									width: "100%",
									maxWidth: 420,
								}}
							>
								<Text
									style={{ marginBottom: 24 }}
									className="text-white font-urbanist text-[20px]"
								>
									Editar Detalhes da Partida
								</Text>

								<View className="mb-4">
									<Text
										style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}
										className="font-urbanist"
									>
										Data
									</Text>
									<Text
										style={{ color: "#AAAAAA", fontSize: 12, marginBottom: 8 }}
										className="font-urbanist"
									>
										Escolha os melhores dias para a partida.
									</Text>
									<View
										style={{
											borderWidth: 2,
											borderColor: "#4F4F4F",
											borderRadius: 12,
											overflow: "hidden",
										}}
									>
										<CalendarioJogos
											dataSelecionada={dataEdicao}
											onSelecionarData={setDataEdicao}
											textoBotao="OK"
											onPressConfirmar={() => {}}
										/>
									</View>
								</View>

								<View className="mb-4">
									<Text
										style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}
										className="font-urbanist"
									>
										Horário
									</Text>
									<Text
										style={{ color: "#AAAAAA", fontSize: 12, marginBottom: 8 }}
										className="font-urbanist"
									>
										Escolha os melhores horários para a partida.
									</Text>
									<View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
										<View
											style={{
												borderWidth: 2,
												borderColor: "#4F4F4F",
												borderRadius: 8,
												width: 72,
												height: 46,
												alignItems: "center",
												justifyContent: "center",
											}}
										>
											<TextInput
												value={horaEdicao}
												onChangeText={tratarMudancaHora}
												placeholder="HH"
												placeholderTextColor="#AAAAAA"
												keyboardType="number-pad"
												maxLength={2}
												textAlign="center"
												style={{
													width: "100%",
													height: "100%",
													color: "#EDEDED",
													fontSize: 20,
													textAlign: "center",
												}}
											/>
										</View>
										<Text style={{ color: "#EDEDED", fontSize: 22, fontWeight: "600" }}>:</Text>
										<View
											style={{
												borderWidth: 2,
												borderColor: "#4F4F4F",
												borderRadius: 8,
												width: 72,
												height: 46,
												alignItems: "center",
												justifyContent: "center",
											}}
										>
											<TextInput
												ref={minutoInputRef}
												value={minutoEdicao}
												onChangeText={tratarMudancaMinuto}
												placeholder="MM"
												placeholderTextColor="#AAAAAA"
												keyboardType="number-pad"
												maxLength={2}
												textAlign="center"
												style={{
													width: "100%",
													height: "100%",
													color: "#EDEDED",
													fontSize: 20,
													textAlign: "center",
												}}
											/>
										</View>
									</View>
								</View>

								<View className="mb-4">
									<Text
										style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}
										className="font-urbanist"
									>
										Modalidade
									</Text>
									<Text
										style={{ color: "#AAAAAA", fontSize: 12, marginBottom: 8 }}
										className="font-urbanist"
									>
										Escolha a modalidade da partida.
									</Text>
									<SelectInput
										label=""
										data={opcoesModalidades}
										value={modalidadeSelecionada}
										onChange={setModalidadeSelecionada}
										placeholder="Selecione a modalidade"
										semMargem
									/>
								</View>

								<View className="mb-4">
									<Text
										style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}
										className="font-urbanist"
									>
										Categoria
									</Text>
									<Text
										style={{ color: "#AAAAAA", fontSize: 12, marginBottom: 8 }}
										className="font-urbanist"
									>
										Escolha a categoria da partida.
									</Text>
									<SelectInput
										label=""
										data={opcoesCategorias}
										value={categoriaSelecionada}
										onChange={setCategoriaSelecionada}
										placeholder="Selecione a categoria"
										semMargem
									/>
								</View>

								<View
									style={{
										flexDirection: "row",
										justifyContent: "space-between",
										alignItems: "center",
										marginTop: 8,
									}}
								>
									<TouchableOpacity
										onPress={limparCamposEdicao}
										hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
									>
										<Text
											style={{ color: "#1E9E43" }}
											className="font-urbanist font-medium text-[16px]"
										>
											Limpar
										</Text>
									</TouchableOpacity>

									<View style={{ flexDirection: "row", gap: 20 }}>
										<TouchableOpacity
											onPress={() => setModalEditarVisivel(false)}
											hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
										>
											<Text
												style={{ color: "#1E9E43" }}
												className="font-urbanist font-medium text-[16px]"
											>
												Cancelar
											</Text>
										</TouchableOpacity>
										<TouchableOpacity
											onPress={() => setModalEditarVisivel(false)}
											hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
										>
											<Text
												style={{ color: "#1E9E43" }}
												className="font-urbanist font-medium text-[16px]"
											>
												OK
											</Text>
										</TouchableOpacity>
									</View>
								</View>
							</View>
						</ScrollView>
					</View>
				</Modal>
			</View>
		</SafeAreaView>
	);
}
