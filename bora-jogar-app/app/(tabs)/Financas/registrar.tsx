import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Calendar } from "lucide-react-native";
import Modal from "react-native-modal";

import CalendarioJogos, { DiaComJogo } from "@/components/calendarioJogos";
import Header from "@/components/header";
import Input from "@/components/input";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { useTheme } from "@/context/themeContext";
import api from "@/services/axios";

type TipoRegistro = "entrada" | "saida";

interface TransacaoCalendario {
  ID_transacao: number;
  data: string;
}

interface Etiqueta {
  ID_etiqueta: number;
  etiqueta: string;
  padrao?: boolean;
  ID_usuario?: number | null;
}

interface TransacaoEdicaoParams {
  ID_transacao: number;
  valor: number;
  titulo: string;
  tipo: TipoRegistro;
  descricao?: string;
  data: string;
  etiquetas: string[];
}

function formatarValorDigitado(valor: string) {
  const somenteNumeros = valor.replace(/\D/g, "");

  if (!somenteNumeros) {
    return "";
  }

  const valorEmCentavos = Number(somenteNumeros) / 100;

  return valorEmCentavos.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatarDataInput(data: string | null) {
  if (!data) {
    return "";
  }

  const [ano, mes, dia] = data.split("-");

  if (!ano || !mes || !dia) {
    return "";
  }

  return `${dia}/${mes}/${ano}`;
}

function converterParaNumero(valor: string) {
  const somenteNumeros = valor.replace(/\D/g, "");

  if (!somenteNumeros) {
    return 0;
  }

  return Number(somenteNumeros) / 100;
}

function converterDataParaIso(data: string | null) {
  if (!data) {
    return undefined;
  }

  const [ano, mes, dia] = data.split("-").map(Number);

  if (!ano || !mes || !dia) {
    return undefined;
  }

  return new Date(ano, mes - 1, dia, 12, 0, 0, 0).toISOString();
}

function aguardarProximoFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function converterIsoParaDataInput(data: string | undefined) {
  if (!data) {
    return null;
  }

  const parteData = data.slice(0, 10);
  const [ano, mes, dia] = parteData.split("-");

  if (!ano || !mes || !dia) {
    return null;
  }

  return `${ano}-${mes}-${dia}`;
}

export default function RegistrarTransacaoPage() {
  const params = useLocalSearchParams<{ tipo?: string; transacao?: string }>();
  const { user } = useAuth();
  const { team, fetchTeamResumo } = useTeam();
  const { brandColor } = useTheme();

  const tipo: TipoRegistro = params.tipo === "entrada" ? "entrada" : "saida";
  const ehSaida = tipo === "saida";
  const transacaoEdicao = useMemo<TransacaoEdicaoParams | null>(() => {
    if (!params.transacao || Array.isArray(params.transacao)) {
      return null;
    }

    try {
      return JSON.parse(decodeURIComponent(params.transacao)) as TransacaoEdicaoParams;
    } catch (error) {
      console.log("Erro ao ler transacao para edicao:", error);
      return null;
    }
  }, [params.transacao]);
  const emEdicao = !!transacaoEdicao?.ID_transacao;

  const [valor, setValor] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [dataTransacao, setDataTransacao] = useState<string | null>(null);
  const [calendarioAberto, setCalendarioAberto] = useState(false);
  const [modalEtiquetasAberto, setModalEtiquetasAberto] = useState(false);
  const [modalConfirmacaoAberto, setModalConfirmacaoAberto] = useState(false);
  const [diasComTransacao, setDiasComTransacao] = useState<DiaComJogo[]>([]);
  const [etiquetasDisponiveis, setEtiquetasDisponiveis] = useState<Etiqueta[]>([]);
  const [etiquetasSelecionadas, setEtiquetasSelecionadas] = useState<string[]>([]);
  const [novaEtiqueta, setNovaEtiqueta] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [criandoEtiqueta, setCriandoEtiqueta] = useState(false);

  const idTime = team?.ID_time;
  const corValor = ehSaida ? "#FF5252" : "#25C552";
  const valorFormatado = useMemo(() => formatarValorDigitado(valor), [valor]);
  const dataFormatada = useMemo(
    () => formatarDataInput(dataTransacao),
    [dataTransacao]
  );
  const etiquetaPrincipal = etiquetasSelecionadas[0] ?? "Sem etiqueta";

  useEffect(() => {
    if (user?.ID_usuario && !team) {
      fetchTeamResumo(user.ID_usuario);
    }
  }, [fetchTeamResumo, team, user?.ID_usuario]);

  useEffect(() => {
    if (!transacaoEdicao) {
      return;
    }

    setValor(String(Math.round((transacaoEdicao.valor ?? 0) * 100)));
    setTitulo(transacaoEdicao.titulo ?? "");
    setDescricao(transacaoEdicao.descricao ?? "");
    setDataTransacao(converterIsoParaDataInput(transacaoEdicao.data));
    setEtiquetasSelecionadas(transacaoEdicao.etiquetas ?? []);
  }, [transacaoEdicao]);

  useEffect(() => {
    async function buscarDatasComTransacao() {
      if (!idTime) {
        return;
      }

      try {
        const response = await api.get<TransacaoCalendario[]>(`/transacao/${idTime}`);
        const diasMarcados = (response.data ?? []).map((transacao) => ({
          dia: transacao.data,
        }));

        setDiasComTransacao(diasMarcados);
      } catch (error) {
        console.log("Erro ao buscar datas das transacoes:", error);
        setDiasComTransacao([]);
      }
    }

    buscarDatasComTransacao();
  }, [idTime]);

  async function buscarEtiquetas() {
    try {
      const response = await api.get<Etiqueta[]>("/etiqueta");
      setEtiquetasDisponiveis(response.data ?? []);
    } catch (error) {
      console.log("Erro ao buscar etiquetas:", error);
      setEtiquetasDisponiveis([]);
    }
  }

  useEffect(() => {
    void buscarEtiquetas();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      void buscarEtiquetas();
    }, [])
  );

  function alternarEtiqueta(nomeEtiqueta: string) {
    setEtiquetasSelecionadas((atual) => {
      if (atual.includes(nomeEtiqueta)) {
        return atual.filter((item) => item !== nomeEtiqueta);
      }

      if (atual.length >= 5) {
        return atual;
      }

      return [...atual, nomeEtiqueta];
    });
  }

  async function adicionarNovaEtiquetaLocal() {
    const nomeNormalizado = novaEtiqueta.trim();

    if (etiquetasDisponiveis.length >= 65) {
      Alert.alert("Limite atingido", "Voce ja atingiu o limite de etiquetas disponiveis.");
      return;
    }

    if (
      !nomeNormalizado ||
      etiquetasDisponiveis.some(
        (item) => item.etiqueta.toLowerCase() === nomeNormalizado.toLowerCase()
      )
    ) {
      return;
    }

    try {
      setCriandoEtiqueta(true);
      await aguardarProximoFrame();
      const response = await api.post<Etiqueta>("/etiqueta", {
        etiqueta: nomeNormalizado,
      });

      const etiquetaCriada = response.data;

      setEtiquetasDisponiveis((atual) => [...atual, etiquetaCriada]);
      setEtiquetasSelecionadas((atual) => {
        if (atual.length >= 5) {
          return atual;
        }

        return [...atual, etiquetaCriada.etiqueta];
      });
      setNovaEtiqueta("");
    } catch (error) {
      console.log("Erro ao criar etiqueta:", error);
      Alert.alert("Erro", "Nao foi possivel criar a etiqueta.");
    } finally {
      setCriandoEtiqueta(false);
    }
  }

  function validarFormulario() {
    if (!idTime) {
      Alert.alert("Erro", "Nao foi possivel identificar o time.");
      return false;
    }

    if (!converterParaNumero(valor)) {
      Alert.alert("Campo obrigatorio", "Informe um valor para a transacao.");
      return false;
    }

    if (!titulo.trim()) {
      Alert.alert("Campo obrigatorio", "Informe um titulo para a transacao.");
      return false;
    }

    if (!dataTransacao) {
      Alert.alert("Campo obrigatorio", "Selecione a data da transacao.");
      return false;
    }

    if (etiquetasSelecionadas.length === 0) {
      Alert.alert("Campo obrigatorio", "Selecione ao menos uma etiqueta.");
      return false;
    }

    return true;
  }

  function abrirConfirmacaoRegistro() {
    if (!validarFormulario()) {
      return;
    }

    setModalConfirmacaoAberto(true);
  }

  function resetarFormulario() {
    setValor("");
    setTitulo("");
    setDescricao("");
    setDataTransacao(null);
    setEtiquetasSelecionadas([]);
    setNovaEtiqueta("");
  }

  async function registrarTransacao() {
    const valorNumerico = converterParaNumero(valor);

    try {
      setSalvando(true);
      const idsEtiquetas = etiquetasSelecionadas
        .map(
          (nomeEtiqueta) =>
            etiquetasDisponiveis.find((item) => item.etiqueta === nomeEtiqueta)?.ID_etiqueta
        )
        .filter((id): id is number => typeof id === "number");

      if (idsEtiquetas.length !== etiquetasSelecionadas.length) {
        Alert.alert("Erro", "Nao foi possivel identificar todas as etiquetas selecionadas.");
        return;
      }

      const payload = {
        valor: valorNumerico,
        tipo,
        titulo: titulo.trim(),
        descricao: descricao.trim() ? descricao.trim() : undefined,
        data: converterDataParaIso(dataTransacao),
        ID_time: idTime,
        etiquetas: idsEtiquetas,
      };

      if (emEdicao && transacaoEdicao?.ID_transacao) {
        await api.patch(`/transacao/${transacaoEdicao.ID_transacao}`, payload);
      } else {
        await api.post("/transacao", payload);
      }

      if (user?.ID_usuario) {
        await fetchTeamResumo(user.ID_usuario);
      }

      resetarFormulario();
      setModalConfirmacaoAberto(false);
      router.replace("/(tabs)/Financas/page");
    } catch (error) {
      console.log("Erro ao salvar transacao:", error);
      Alert.alert(
        "Erro",
        emEdicao
          ? "Nao foi possivel atualizar a transacao."
          : "Nao foi possivel registrar a transacao."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-color-background" edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
      <View className="flex-1 bg-color-background">
        <Header
          titulo={ehSaida ? "Registrar saida" : "Registrar entrada"}
          mostrarVoltar
          onPressVoltar={() => router.replace("/(tabs)/Financas/page")}
        />

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row items-center">
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.replace("/(tabs)/Financas/registrar?tipo=saida")}
              className={`${ehSaida ? "bg-[#FF5252]" : "bg-transparent"} mr-4 rounded-xl px-6 py-3`}
            >
              <Text
                className={`${ehSaida ? "text-[#2B2B2B]" : "text-color-body"} font-urbanist text-[16px] font-medium`}
              >
                Registrar Saida
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.replace("/(tabs)/Financas/registrar?tipo=entrada")}
              className={`${!ehSaida ? "bg-[#25C552]" : "bg-transparent"} rounded-xl px-2 py-3`}
            >
              <Text
                className={`${!ehSaida ? "text-[#2B2B2B]" : "text-color-body"} font-urbanist text-[16px] font-medium`}
              >
                Registrar Entrada
              </Text>
            </TouchableOpacity>
          </View>

          <View className="mt-12">
            <Text className="mb-4 text-[15px] font-urbanist text-color-body">
              Valor
            </Text>

            <View
              className={`border-b pb-4 ${ehSaida ? "border-b-[#FF5252]" : "border-b-[#25C552]"}`}
            >
              <View className="flex-row items-end">
                <Text
                  className={`${ehSaida ? "text-[#FF5252]" : "text-[#25C552]"} mr-3 pb-1 font-urbanist text-[30px] font-light`}
                >
                  {ehSaida ? "-" : "+"}
                </Text>

                <Text
                  className={`${ehSaida ? "text-[#FF5252]" : "text-[#25C552]"} mr-2 font-urbanist text-[54px] font-light leading-[60px]`}
                >
                  R$
                </Text>

                <TextInput
                  value={valorFormatado}
                  onChangeText={(texto) => setValor(texto.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                  placeholder="000,00"
                  placeholderTextColor={corValor}
                  cursorColor={corValor}
                  selectionColor={corValor}
                  underlineColorAndroid="transparent"
                  autoCorrect={false}
                  maxLength={12}
                  className={`${ehSaida ? "text-[#FF5252]" : "text-[#25C552]"} h-[64px] flex-1 border-0 p-0 font-urbanist text-[54px] font-light leading-[60px] outline-none`}
                />
              </View>
            </View>
          </View>

          <View className="mt-8">
            <Input
              label="Titulo"
              value={titulo}
              onChangeText={setTitulo}
              placeholder="Adicionar Titulo"
              semMargem
            />
          </View>

          <View className="mt-6">
            <Text className="mb-1 text-sm font-extralight font-urbanist text-color-body">
              Data
            </Text>

            <View className="mt-2 flex-row items-center overflow-hidden rounded-lg border-2 border-[#4F4F4F]">
              <TextInput
                value={dataFormatada}
                placeholder="DD/MM/AAAA"
                placeholderTextColor="#EDEDED"
                editable={false}
                underlineColorAndroid="transparent"
                className="flex-1 border-0 px-4 py-3 font-urbanist text-color-body outline-none"
              />

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setCalendarioAberto((aberto) => !aberto)}
                className="h-[50px] w-[52px] items-center justify-center"
              >
                <Calendar size={20} color="#25C552" />
              </TouchableOpacity>
            </View>
          </View>

          <View className="mt-6">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-sm font-extralight font-urbanist text-color-body">
                Etiquetas
              </Text>
              <Text className="font-urbanist text-[12px] text-gray-3">
                {`${etiquetasSelecionadas.length}/5`}
              </Text>
            </View>

            <View className="flex-row flex-wrap gap-2">
              {etiquetasSelecionadas.map((etiqueta) => (
                <TouchableOpacity
                  key={etiqueta}
                  activeOpacity={0.85}
                  onPress={() => alternarEtiqueta(etiqueta)}
                  className="self-start rounded-full bg-[#2D7D41] px-3 py-2"
                >
                  <Text className="font-urbanist text-[13px] text-color-body">
                    {etiqueta}
                  </Text>
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setModalEtiquetasAberto(true)}
                className="self-start rounded-full border border-[#25C552] px-3 py-2"
              >
                <Text className="font-urbanist text-[13px] text-[#25C552]">
                  + Adicionar etiqueta
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View className="mt-6">
            <Input
              label="Descricao"
              value={descricao}
              onChangeText={setDescricao}
              placeholder="Adicionar Descricao"
              semMargem
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={salvando}
            onPress={abrirConfirmacaoRegistro}
            className="mt-10 w-full items-center justify-center rounded-full border-2 border-[#25C552] py-3"
          >
            {salvando ? (
              <ActivityIndicator size="small" color={brandColor} />
            ) : (
              <Text className="font-urbanist text-[16px] font-medium text-color-body">
                {emEdicao ? "Salvar" : "Registrar"}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
      </KeyboardAvoidingView>

      <Modal
        isVisible={modalEtiquetasAberto}
        onBackdropPress={() => setModalEtiquetasAberto(false)}
        onBackButtonPress={() => setModalEtiquetasAberto(false)}
        animationIn="zoomIn"
        animationOut="zoomOut"
        animationInTiming={220}
        animationOutTiming={180}
        backdropTransitionInTiming={220}
        backdropTransitionOutTiming={180}
        backdropOpacity={0.75}
        backdropColor="#000000"
        coverScreen
        statusBarTranslucent
        avoidKeyboard
        style={{ margin: 0, alignItems: "center", justifyContent: "center" }}
      >
        <View className="w-[92%] max-w-[430px] rounded-[28px] bg-color-background px-5 py-5">
          <Text className="border-b border-[#4A4A4A] pb-4 text-center font-urbanist text-[22px] text-color-body">
            Adicionar etiqueta
          </Text>

          <View className="mt-5" />

          <View className="flex-row flex-wrap gap-2">
            {etiquetasDisponiveis.map((etiqueta) => {
              const selecionada = etiquetasSelecionadas.includes(etiqueta.etiqueta);

              return (
                <TouchableOpacity
                  key={etiqueta.ID_etiqueta}
                  activeOpacity={0.85}
                  onPress={() => alternarEtiqueta(etiqueta.etiqueta)}
                  className={`rounded-full px-3 py-2 ${selecionada ? "bg-[#2D7D41]" : "border border-[#25C552]"}`}
                >
                  <Text className="font-urbanist text-[13px] text-color-body">
                    {etiqueta.etiqueta}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity activeOpacity={0.85} className="mt-5 self-start">
            <Text className="font-urbanist text-[15px] text-[#25C552]">
              Editar
            </Text>
          </TouchableOpacity>

          <View className="mt-6 border-t border-[#4A4A4A] pt-5">
            <View className="flex-row items-center gap-3">
              <View className="flex-1">
                <View className="border-b border-[#EDEDED]">
                  <TextInput
                    value={novaEtiqueta}
                    onChangeText={setNovaEtiqueta}
                    placeholder="Nome da etiqueta"
                    placeholderTextColor="#A3A3A3"
                    maxLength={20}
                    underlineColorAndroid="transparent"
                    className="border-0 px-0 py-2 font-urbanist text-color-body outline-none"
                  />
                </View>
                <Text className="mt-1 text-right font-urbanist text-[12px] text-gray-3">
                  {`${novaEtiqueta.length}/20`}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={criandoEtiqueta}
                onPress={() => {
                  Keyboard.dismiss();
                  void adicionarNovaEtiquetaLocal();
                }}
                className="rounded-full border border-[#25C552] px-4 py-2"
              >
                {criandoEtiqueta ? (
                  <ActivityIndicator size="small" color="#25C552" />
                ) : (
                  <Text className="font-urbanist text-[16px] text-[#25C552]">
                    + Nova etiqueta
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View className="mt-6 flex-row items-center justify-between border-t border-[#4A4A4A] pt-5">
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setEtiquetasSelecionadas([])}
            >
              <Text className="font-urbanist text-[18px] font-medium text-[#25C552]">
                Limpar selecao
              </Text>
            </TouchableOpacity>

            <View className="flex-row items-center gap-8">
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setModalEtiquetasAberto(false)}
              >
                <Text className="font-urbanist text-[18px] font-medium text-[#25C552]">
                  Cancelar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setModalEtiquetasAberto(false)}
              >
                <Text className="font-urbanist text-[18px] font-medium text-[#25C552]">
                  OK
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        isVisible={modalConfirmacaoAberto}
        onBackdropPress={() => !salvando && setModalConfirmacaoAberto(false)}
        onBackButtonPress={() => !salvando && setModalConfirmacaoAberto(false)}
        animationIn="zoomIn"
        animationOut="zoomOut"
        animationInTiming={220}
        animationOutTiming={180}
        backdropTransitionInTiming={220}
        backdropTransitionOutTiming={180}
        backdropOpacity={0.75}
        backdropColor="#000000"
        coverScreen
        statusBarTranslucent
        style={{ margin: 0, alignItems: "center", justifyContent: "center" }}
      >
        <View className="w-[92%] max-w-[430px] overflow-hidden rounded-[20px] bg-color-background">
          <View className="px-5 py-6">
            <Text className="font-urbanist text-[22px] text-color-body">
              {emEdicao
                ? ehSaida
                  ? "Deseja salvar a seguinte saida ?"
                  : "Deseja salvar a seguinte entrada ?"
                : ehSaida
                  ? "Deseja registrar a seguinte saida ?"
                  : "Deseja registrar a seguinte entrada ?"}
            </Text>

            <View
              className="mt-5 rounded-2xl px-4 py-4"
              style={{ backgroundColor: "#3A3A3A" }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1 justify-center pr-4">
                  <Text className="ml-1 font-urbanist text-[18px] font-medium text-color-body">
                    {titulo.trim()}
                  </Text>

                  <View
                    className="mt-2 self-start rounded-full px-3 py-1"
                    style={{ backgroundColor: "#2D7D41" }}
                  >
                    <Text className="font-urbanist text-[12px] text-color-body">
                      {etiquetaPrincipal}
                    </Text>
                  </View>
                </View>

                <View className="items-end">
                  <Text
                    className="font-urbanist text-[16px] font-medium"
                    style={{ color: ehSaida ? "#EC6A5F" : "#25C552" }}
                  >
                    {`${ehSaida ? "-" : "+"} R$ ${valorFormatado || "0,00"}`}
                  </Text>
                  <Text className="mt-1 font-urbanist text-[12px] text-[#BEBEBE]">
                    {dataFormatada}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View className="flex-row border-t border-[#555555]">
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={salvando}
              onPress={() => setModalConfirmacaoAberto(false)}
              className="flex-1 items-center justify-center py-4"
            >
              <Text className="font-urbanist text-[18px] font-medium text-[#25C552]">
                Cancelar
              </Text>
            </TouchableOpacity>

            <View className="w-px bg-[#555555]" />

            <TouchableOpacity
              activeOpacity={0.85}
              disabled={salvando}
              onPress={registrarTransacao}
              className="flex-1 items-center justify-center py-4"
            >
              {salvando ? (
                <ActivityIndicator size="small" color={brandColor} />
              ) : (
                <Text className="font-urbanist text-[18px] font-medium text-[#25C552]">
                  {emEdicao ? "Salvar" : "Registrar"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        isVisible={calendarioAberto}
        onBackdropPress={() => setCalendarioAberto(false)}
        onBackButtonPress={() => setCalendarioAberto(false)}
        animationIn="zoomIn"
        animationOut="zoomOut"
        animationInTiming={220}
        animationOutTiming={180}
        backdropTransitionInTiming={220}
        backdropTransitionOutTiming={180}
        backdropOpacity={0.75}
        backdropColor="#000000"
        coverScreen
        statusBarTranslucent
        style={{ margin: 0, alignItems: "center", justifyContent: "center" }}
      >
        <View className="w-[92%] max-w-[430px] rounded-[32px] bg-color-background px-4 py-4">
          <CalendarioJogos
            diasComJogo={diasComTransacao}
            dataSelecionada={dataTransacao}
            onSelecionarData={setDataTransacao}
            textoBotao="OK"
            textoBotaoCancelar="Cancelar"
            onPressConfirmar={() => setCalendarioAberto(false)}
            onPressCancelar={() => setCalendarioAberto(false)}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}
