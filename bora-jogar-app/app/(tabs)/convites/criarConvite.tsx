import ItemDetalhePartida from "@/components/convites/itemDetalhePartida";
import Header from "@/components/header";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import { Entypo } from "@expo/vector-icons";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Calendar, ChevronDown, Clock, MapPin, User } from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import CalendarioJogos from "@/components/calendarioJogos";
import { Dropdown } from "react-native-element-dropdown";

const OPCOES_MODALIDADES = [
  { label: "Futebol de campo", value: "1" },
  { label: "Futebol de salao", value: "2" },
  { label: "Futebol 7", value: "3" },
  { label: "Futebol de terra", value: "4" },
  { label: "Futebol de areia", value: "5" },
];

function formatarDataDetalhe(data?: string | null) {
  if (!data) return "-";
  const [ano, mes, dia] = data.split("-").map(Number);
  if (!ano || !mes || !dia) return "-";
  return new Date(ano, mes - 1, dia).toLocaleDateString("pt-BR");
}

function dataEhAnteriorAHoje(data: string) {
  const [ano, mes, dia] = data.split("-").map(Number);
  const dataSelecionada = new Date(ano, mes - 1, dia);
  const hoje = new Date();

  hoje.setHours(0, 0, 0, 0);
  return dataSelecionada < hoje;
}

export default function TelaCriarConvite() {
  const router = useRouter();
  const { user } = useAuth();
  const { team } = useTeam();
  const params = useLocalSearchParams<{
    idTime?: string;
    nomeTime?: string;
    fotoTime?: string;
    localizacao?: string;
    categoria?: string;
    jogadores?: string;
  }>();

  const [modalEditarVisivel, setModalEditarVisivel] = useState(false);
  const [calendarioAberto, setCalendarioAberto] = useState(false);
  const [dropdownModalidadeAberto, setDropdownModalidadeAberto] = useState(false);
  const [dataEdicao, setDataEdicao] = useState<string | null>(null);
  const [horaEdicao, setHoraEdicao] = useState("");
  const [minutoEdicao, setMinutoEdicao] = useState("");
  const [localEdicao, setLocalEdicao] = useState("");
  const [modalidadeSelecionada, setModalidadeSelecionada] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const minutoInputRef = useRef<TextInput>(null);

  const idTimeDestino = Number(params.idTime);
  const nomeTime = params.nomeTime ?? "Time";
  const fotoTime = params.fotoTime ?? "";
  const localizacao = params.localizacao ?? "-";
  const categoria = params.categoria ?? "-";

  const dataEdicaoFormatada = useMemo(
    () => (dataEdicao ? formatarDataDetalhe(dataEdicao) : "Selecione a data"),
    [dataEdicao]
  );

  const horarioDetalhe = horaEdicao && minutoEdicao ? `${horaEdicao}:${minutoEdicao}` : "-";
  const modalidadeDetalhe = modalidadeSelecionada
    ? OPCOES_MODALIDADES.find((opcao) => opcao.value === modalidadeSelecionada)?.label ?? "-"
    : "-";
  const localDetalhe = localEdicao.trim() ? localEdicao.trim() : "-";
  const dataDetalhe = formatarDataDetalhe(dataEdicao);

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

  const limparCamposEdicao = () => {
    setDataEdicao(null);
    setHoraEdicao("");
    setMinutoEdicao("");
    setLocalEdicao("");
    setModalidadeSelecionada(null);
    setCalendarioAberto(false);
  };

  const confirmarEdicoes = () => {
    setCalendarioAberto(false);
    setModalEditarVisivel(false);
  };

  const handleEnviarConvite = async () => {
    if (!team?.ID_time || !user?.ID_usuario) {
      Alert.alert("Erro", "Nao foi possivel identificar o seu time.");
      return;
    }

    if (!idTimeDestino || Number.isNaN(idTimeDestino)) {
      Alert.alert("Erro", "Nao foi possivel identificar o time adversario.");
      return;
    }

    if (!dataEdicao || !horaEdicao || !minutoEdicao || !localEdicao.trim() || !modalidadeSelecionada) {
      Alert.alert("Campos obrigatorios", "Preencha data, horario, local e modalidade antes de enviar o convite.");
      return;
    }

    if (dataEhAnteriorAHoje(dataEdicao)) {
      Alert.alert("Data invalida", "Selecione a data de hoje ou uma data futura para o convite.");
      return;
    }

    const dataPartida = new Date(`${dataEdicao}T${horaEdicao}:${minutoEdicao}:00`);

    if (Number.isNaN(dataPartida.getTime())) {
      Alert.alert("Erro", "Data ou horario invalidos.");
      return;
    }

    try {
      setEnviando(true);
      await api.post("/time/convite", {
        ID_time_enviou: team.ID_time,
        ID_time_recebeu: idTimeDestino,
        DT_partida: dataPartida.toISOString(),
        local: localEdicao.trim(),
        id_modalidade: Number(modalidadeSelecionada),
      });
      router.replace("/(tabs)/home/page");
    } catch (error) {
      console.error("Erro ao enviar convite:", error);
      Alert.alert("Erro", "Nao foi possivel enviar o convite. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
      <View className="flex-1 bg-[#333333]">
        <Header titulo="Criar convite" mostrarVoltar />

        <ScrollView
          className="flex-1 px-5"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          <View className="flex-row items-center mt-2 mb-8">
            <View className="w-[56px] h-[56px] rounded-full bg-white overflow-hidden items-center justify-center mr-4">
              {fotoTime ? (
                <Image source={{ uri: fotoTime }} style={{ width: 56, height: 56 }} resizeMode="cover" />
              ) : (
                <User size={24} color="#222222" />
              )}
            </View>

            <View className="flex-1">
              <Text className="text-white font-urbanist text-[22px]" numberOfLines={1}>
                {nomeTime}
              </Text>

              <View className="flex-row items-center mt-1">
                <MapPin size={15} color="#1E9E43" />
                <Text className="text-[#D7D7D7] font-urbanist text-[15px] ml-1" numberOfLines={1}>
                  {localizacao}
                </Text>
              </View>

              <View className="self-start bg-[#196830] rounded-full px-3 py-1 mt-2">
                <Text className="text-white font-urbanist text-[12px]">
                  {categoria}
                </Text>
              </View>
            </View>
          </View>

          <View className="mb-8">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-white font-urbanist text-[28px]">
                Detalhes da Partida
              </Text>
              <TouchableOpacity
                onPress={() => setModalEditarVisivel(true)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text className="text-[#1E9E43] font-urbanist text-[18px]">
                  Editar
                </Text>
              </TouchableOpacity>
            </View>

            <ItemDetalhePartida
              titulo="Data"
              valor={dataDetalhe}
              icone={<Calendar size={18} color="#1E9E43" />}
            />
            <ItemDetalhePartida
              titulo="Horario"
              valor={horarioDetalhe}
              icone={<Clock size={18} color="#1E9E43" />}
            />
            <ItemDetalhePartida
              titulo="Local"
              valor={localDetalhe}
              icone={<MapPin size={18} color="#1E9E43" />}
            />
            <ItemDetalhePartida
              titulo="Modalidade"
              valor={modalidadeDetalhe}
              icone={<Ionicons name="football-outline" size={18} color="#1E9E43" />}
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={enviando}
            onPress={handleEnviarConvite}
            style={{
              width: "100%",
              height: 52,
              borderRadius: 12,
              backgroundColor: "#25C552",
              alignItems: "center",
              justifyContent: "center",
              opacity: enviando ? 0.6 : 1,
            }}
          >
            {enviando ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text className="text-white font-urbanist font-medium text-[16px]">
                Enviar convite
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>

        <Modal
          visible={modalEditarVisivel}
          transparent
          animationType="fade"
          onRequestClose={() => setModalEditarVisivel(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={{ flex: 1 }}
          >
          <Pressable
            onPress={() => setModalEditarVisivel(false)}
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "center",
              alignItems: "center",
              padding: 20,
            }}
          >
            <Pressable
              onPress={() => {}}
              style={{
                width: "100%",
                justifyContent: "center",
                alignItems: "center",
              }}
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
                  position: "relative",
                }}
              >
                <Text
                  style={{ marginBottom: 24, fontSize: 24, letterSpacing: 0.6 }}
                  className="text-white font-urbanist"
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
                    Escolha o melhor dia para a partida.
                  </Text>
                  <Pressable
                    onPress={() => setCalendarioAberto((aberto) => !aberto)}
                    style={{
                      borderWidth: 2,
                      borderColor: "#4F4F4F",
                      borderRadius: 8,
                      height: 46,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingHorizontal: 12,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                      <Calendar size={18} color="#1E9E43" />
                      <Text
                        style={{
                          color: dataEdicao ? "#EDEDED" : "#AAAAAA",
                          fontSize: 16,
                          marginLeft: 10,
                        }}
                        className="font-urbanist"
                      >
                        {dataEdicaoFormatada}
                      </Text>
                    </View>
                    <ChevronDown
                      size={20}
                      color="#EDEDED"
                      style={{
                        transform: [{ rotate: calendarioAberto ? "180deg" : "0deg" }],
                      }}
                    />
                  </Pressable>
                </View>

                <View className="mb-4">
                  <Text
                    style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600" }}
                    className="font-urbanist"
                  >
                    Horario
                  </Text>
                  <Text
                    style={{ color: "#AAAAAA", fontSize: 12, marginBottom: 8 }}
                    className="font-urbanist"
                  >
                    Escolha o melhor horario para a partida.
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
                    Local
                  </Text>
                  <Text
                    style={{ color: "#AAAAAA", fontSize: 12, marginBottom: 8 }}
                    className="font-urbanist"
                  >
                    Informe o local da partida.
                  </Text>
                  <View
                    style={{
                      borderWidth: 2,
                      borderColor: "#4F4F4F",
                      borderRadius: 8,
                      height: 46,
                      flexDirection: "row",
                      alignItems: "center",
                      paddingHorizontal: 12,
                    }}
                  >
                    <MapPin size={18} color="#1E9E43" />
                    <TextInput
                      value={localEdicao}
                      onChangeText={setLocalEdicao}
                      placeholder="Digite o local"
                      placeholderTextColor="#AAAAAA"
                      underlineColorAndroid="transparent"
                      style={{
                        flex: 1,
                        marginLeft: 10,
                        color: "#EDEDED",
                        fontSize: 16,
                        height: "100%",
                        borderWidth: 0,
                        outlineStyle: "none" as any,
                      }}
                    />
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
                    <View
                      style={{
                        borderWidth: 2,
                        borderColor: "#4F4F4F",
                        borderRadius: 8,
                        paddingHorizontal: 12,
                        overflow: "hidden",
                      }}
                    >
                      <Dropdown
                        style={{
                          height: 46,
                          backgroundColor: "transparent",
                        }}
                        containerStyle={{
                          backgroundColor: "#333333",
                          borderRadius: 8,
                          borderWidth: 2,
                          borderColor: "#4F4F4F",
                          overflow: "hidden",
                        }}
                        itemContainerStyle={{
                          backgroundColor: "#333333",
                          borderBottomWidth: 2,
                          borderBottomColor: "#4F4F4F",
                        }}
                        placeholderStyle={{
                          color: "#EDEDED",
                          fontSize: 16,
                        }}
                        selectedTextStyle={{
                          color: "#EDEDED",
                          fontSize: 16,
                        }}
                        itemTextStyle={{
                          color: "#EDEDED",
                          fontSize: 16,
                        }}
                        activeColor="#3F3F3F"
                        data={OPCOES_MODALIDADES}
                        maxHeight={240}
                        labelField="label"
                        valueField="value"
                        placeholder="Selecione a modalidade"
                        value={modalidadeSelecionada}
                        onFocus={() => setDropdownModalidadeAberto(true)}
                        onBlur={() => setDropdownModalidadeAberto(false)}
                        onChange={(item) => {
                          setModalidadeSelecionada(item.value);
                          setDropdownModalidadeAberto(false);
                        }}
                        renderRightIcon={() => (
                          <Entypo
                            name={dropdownModalidadeAberto ? "chevron-up" : "chevron-down"}
                            size={20}
                            color="#EDEDED"
                          />
                        )}
                      />
                    </View>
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
                      onPress={confirmarEdicoes}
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

                {calendarioAberto ? (
                  <Pressable
                    onPress={() => setCalendarioAberto(false)}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      backgroundColor: "rgba(0,0,0,0.45)",
                      justifyContent: "center",
                      alignItems: "center",
                      padding: 16,
                      borderRadius: 12,
                      zIndex: 30,
                    }}
                  >
                    <Pressable
                      onPress={() => {}}
                      style={{
                        width: "100%",
                        borderWidth: 2,
                        borderColor: "#4F4F4F",
                        borderRadius: 12,
                        overflow: "hidden",
                        backgroundColor: "#333333",
                      }}
                    >
                      <CalendarioJogos
                        dataSelecionada={dataEdicao}
                        onSelecionarData={setDataEdicao}
                        textoBotao="OK"
                        onPressConfirmar={() => setCalendarioAberto(false)}
                      />
                    </Pressable>
                  </Pressable>
                ) : null}
              </View>
            </Pressable>
          </Pressable>
          </KeyboardAvoidingView>
        </Modal>
      </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
