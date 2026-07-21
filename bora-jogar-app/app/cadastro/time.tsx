import Botao from "@/components/botao";
import DisponibilidadeTimeInput from "@/components/disponibilidadeTimeInput";
import Input from "@/components/input";
import SelectInput from "@/components/selectInput";
import Voltar from "@/components/voltar";
import { Formik } from "formik";
import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Platform,
  Animated,
  Alert,
  Image,
  Modal,
  Dimensions,
  Pressable,
} from "react-native";
import * as Yup from "yup";
import { Entypo, Feather } from "@expo/vector-icons";
import api from "@/services/axios";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import ColorPicker, {
  Panel3,
  BrightnessSlider,
  Preview,
} from "reanimated-color-picker";
import {
  TimeAvailabilityDay,
  validateTeamAvailability,
} from "@/utils/teamAvailability";

type CampoCor = "cor1" | "cor2";

function CampoCor({
  label,
  valor,
  onPress,
}: Readonly<{ label: string; valor: string; onPress: () => void }>) {
  return (
    <View className="w-full">
      <Text className="text-sm font-extralight text-color-body mb-1 font-urbanist">
        {label}
      </Text>

      <TouchableOpacity
        onPress={onPress}
        className="flex-row items-center rounded-lg px-4 py-3"
        style={{ borderWidth: 2, borderColor: "#4F4F4F", gap: 12 }}
      >
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: valor || "#FFFFFF",
            borderWidth: 2,
            borderColor: "#4F4F4F",
          }}
        />
        <Text className="text-color-body font-urbanist">
          {valor ? valor.toUpperCase() : "Selecione uma cor"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function formatarTelefone(valor: string) {
  const numeros = valor.replace(/\D/g, "").slice(0, 11);

  if (numeros.length === 0) return "";
  if (numeros.length <= 2) return `(${numeros}`;
  if (numeros.length <= 7) return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;

  return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

const validationSchema = Yup.object().shape({
  time: Yup.string().required("O nome do time é obrigatório"),
  patrono: Yup.string().required("O nome do patrono é obrigatório"),
  cor1: Yup.string().required("A cor da camisa 1 é obrigatória"),
  cor2: Yup.string().required("A cor da camisa 2 é obrigatória"),
  cep: Yup.string().required("O CEP é obrigatório"),
  numero: Yup.string(),
  complemento: Yup.string(),
  email: Yup.string()
    .required("O e-mail é obrigatório")
    .email("Insira um e-mail válido"),
  telefone: Yup.string()
    .required("O telefone é obrigatório")
    .test("telefone-valido", "Insira um telefone válido", (value) => {
      const numeros = (value || "").replace(/\D/g, "");
      return numeros.length === 11;
    }),
  senha: Yup.string().required("A senha é obrigatória"),
  confirmarSenha: Yup.string()
    .required("Campo obrigatório")
    .oneOf([Yup.ref("senha")], "As senhas devem ser iguais"),
});

type DropdownItem = {
  label: string;
  value: number;
};

type ModalidadeResponse = {
  ID_modalidade: number;
  modalidade: string;
};

type CategoriaResponse = {
  ID_categoria: number;
  categoria: string;
};

type SedeItem = {
  label: string;
  value: string;
};

type CadastroResponse = {
  time?: {
    ID_time: number;
  };
  ID_time?: number;
  usuario?: {
    id?: number;
    ID_usuario?: number;
  };
};

export default function CadastroTime() {
  const router = useRouter();
  const scrollY = useRef(new Animated.Value(0)).current;

  const patronoRef = useRef<TextInput>(null);
  const cepRef = useRef<TextInput>(null);
  const numeroRef = useRef<TextInput>(null);
  const complementoRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const telefoneRef = useRef<TextInput>(null);
  const senhaRef = useRef<TextInput>(null);
  const confirmarSenhaRef = useRef<TextInput>(null);

  const [isCarregando, setIsCarregando] = useState(false);
  const [termosAceitos, setTermosAceitos] = useState(false);
  const [mensagemErroCadastro, setMensagemErroCadastro] = useState("");

  const [estado, setEstado] = useState("");
  const [cidade, setCidade] = useState("");
  const [bairro, setBairro] = useState("");
  const [rua, setRua] = useState("");
  const [showLocationFields, setShowLocationFields] = useState(false);

  const [selectedModalidade, setSelectedModalidade] = useState<number | null>(1);
  const [selectedCategoria, setSelectedCategoria] = useState<number | null>(1);
  const [selectedSede, setSelectedSede] = useState<string | null>("Campo do time");
  const [logoTime, setLogoTime] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [disponibilidade, setDisponibilidade] = useState<TimeAvailabilityDay[]>([]);
  const [mensagemErroDisponibilidade, setMensagemErroDisponibilidade] = useState("");

  const [modalCorVisivel, setModalCorVisivel] = useState(false);
  const [campoCorEditando, setCampoCorEditando] = useState<CampoCor>("cor1");

  const { width: larguraTela, height: alturaTela } = Dimensions.get("window");
  const isDesktopModalCor = larguraTela >= 768;
  const modalCorLargura = isDesktopModalCor ? 420 : larguraTela * 0.9;
  const modalCorAltura = isDesktopModalCor ? 520 : alturaTela * 0.9;

  const opcoesModalidade: DropdownItem[] = [
    { label: "Futebol de campo", value: 1 },
    { label: "Futebol de salão", value: 2 },
    { label: "Futebol 7", value: 3 },
    { label: "Futebol de terra", value: 4 },
    { label: "Futebol de areia", value: 5 },
  ];

  const opcoesCategoria: DropdownItem[] = [
    { label: "Sub-13", value: 1 },
    { label: "Sub-15", value: 2 },
    { label: "Sub-17", value: 3 },
    { label: "Adulto", value: 4 },
    { label: "Infantil", value: 5 },
    { label: "Feminino", value: 6 },
    { label: "Veterano", value: 7 },
    { label: "Juvenil", value: 8 },
  ];

  const opcoesSede: SedeItem[] = [
    { label: "Campo do time", value: "Campo do time" },
    { label: "Casa do patrono", value: "Casa do patrono" },
    { label: "Casa de algum jogador", value: "Casa de algum jogador" },
  ];

  const selecionarLogo = async () => {
    try {
      const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissao.granted) {
        Alert.alert(
          "Permissão necessária",
          "Permita o acesso à galeria para selecionar a logo do time."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"] as any,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setLogoTime(result.assets[0]);
      }
    } catch (error) {
      console.log("Erro ao selecionar imagem:", error);
      Alert.alert("Erro", "Não foi possível selecionar a imagem.");
    }
  };

  const limparEndereco = () => {
    setCidade("");
    setEstado("");
    setBairro("");
    setRua("");
    setShowLocationFields(false);
  };

  const fetchCEPData = async (cep: string) => {
    try {
      const cepLimpo = cep.replace(/\D/g, "");

      if (cepLimpo.length !== 8) {
        limparEndereco();
        return;
      }

      const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await response.json();

      if (!data.erro) {
        setCidade(data.localidade || "");
        setEstado(data.uf || "");
        setBairro(data.bairro || "");
        setRua(data.logradouro || "");
        setShowLocationFields(true);
      } else {
        limparEndereco();
      }
    } catch (error) {
      console.error("Erro ao buscar CEP:", error);
      limparEndereco();
    }
  };

  const extrairIdTime = (data: CadastroResponse): number | null => {
    if (data?.time?.ID_time) return data.time.ID_time;
    if (data?.ID_time) return data.ID_time;
    return null;
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: "#333333" }}
    >
      <ScrollView
        style={{ flex: 1 }}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        showsVerticalScrollIndicator
        showsHorizontalScrollIndicator={false}
      >
        <View
          className="w-screen justify-start flex flex-col"
          style={{ paddingHorizontal: 30 }}
        >
          <Voltar />

          <Formik
            initialValues={{
              time: "",
              patrono: "",
              cor1: "",
              cor2: "",
              cep: "",
              email: "",
              telefone: "",
              senha: "",
              confirmarSenha: "",
              numero: "",
              complemento: "",
            }}
            validationSchema={validationSchema}
            onSubmit={async (values, { setErrors, setTouched, resetForm }) => {
              try {
                setIsCarregando(true);
                setMensagemErroCadastro("");

                if (!termosAceitos) {
                  setTouched({ confirmarSenha: true });
                  setErrors({
                    confirmarSenha: "Você precisa aceitar os termos para continuar",
                  });
                  return;
                }

                if (!selectedCategoria) {
                  setErrors({
                    time: "Selecione uma categoria",
                  });
                  return;
                }

                if (showLocationFields && !values.numero.trim()) {
                  setTouched({ numero: true });
                  setErrors({
                    numero: "O número do endereço é obrigatório",
                  });
                  return;
                }

                const numeroConvertido = values.numero
                  ? Number(values.numero)
                  : undefined;

                if (values.numero && Number.isNaN(numeroConvertido)) {
                  setErrors({
                    numero: "Número inválido",
                  });
                  return;
                }

                const mensagemDisponibilidade =
                  validateTeamAvailability(disponibilidade);

                if (mensagemDisponibilidade) {
                  setMensagemErroDisponibilidade(mensagemDisponibilidade);
                  Alert.alert("Disponibilidade invalida", mensagemDisponibilidade);
                  return;
                }

                setMensagemErroDisponibilidade("");

                const payload = {
                  email: values.email,
                  telefone: values.telefone || undefined,
                  hash_senha: values.senha,
                  NM_time: values.time,
                  NM_patrono: values.patrono,
                  cor_uniforme_um: values.cor1,
                  cor_uniforme_dois: values.cor2,
                  ID_categoria: selectedCategoria,
                  ID_modalidades: selectedModalidade ? [selectedModalidade] : [],
                  tipo_sede: selectedSede || undefined,
                  rua: rua || undefined,
                  numero: numeroConvertido,
                  bairro: bairro || undefined,
                  cidade: cidade || undefined,
                  estado: estado || undefined,
                  complemento: values.complemento || undefined,
                  disponibilidade,
                };

                console.log("Payload cadastro:", payload);

                const response = await api.post<CadastroResponse>(
                  "/usuario/time",
                  payload
                );

                console.log("Resposta cadastro:", response.data);

                const idTime = extrairIdTime(response.data);

                if (!idTime) {
                  throw new Error("Não foi possível obter o ID do time criado.");
                }

                if (logoTime) {
                  try {
                    const formData = new FormData();

                    if (Platform.OS === "web" && (logoTime as any).file) {
                      formData.append("foto", (logoTime as any).file);
                    } else {
                      formData.append("foto", {
                        uri: logoTime.uri,
                        name: logoTime.fileName || "logo-time.jpg",
                        type: logoTime.mimeType || "image/jpeg",
                      } as any);
                    }

                    const uploadResponse = await api.post(
                      `/time/${idTime}/foto`,
                      formData,
                      {
                        headers: {
                          "Content-Type": "multipart/form-data",
                        },
                      }
                    );

                    console.log("Foto do time enviada com sucesso:", uploadResponse.data);
                  } catch (uploadError: any) {
                    console.error("Erro ao fazer upload da foto do time:", uploadError);
                    console.error("Resposta upload:", uploadError?.response?.data);

                    Alert.alert(
                      "Cadastro parcial",
                      "Usuário e time foram criados, mas houve erro ao enviar a foto."
                    );
                    return;
                  }
                }

                Alert.alert("Sucesso", "Cadastro realizado com sucesso!");
                resetForm();
                setLogoTime(null);
                setTermosAceitos(false);
                setMensagemErroCadastro("");
                limparEndereco();
                setSelectedModalidade(1);
                setSelectedCategoria(1);
                setSelectedSede("Campo do time");
                setDisponibilidade([]);
                setMensagemErroDisponibilidade("");

                router.replace("/login/logar");
              } catch (error: any) {
                console.log("Erro completo:", error);
                console.log("Resposta do back:", error?.response?.data);
                console.log("Status:", error?.response?.status);
                console.log("Mensagem:", error?.message);

                const status = error?.response?.status;
                const mensagemErro =
                  error?.response?.data?.message ||
                  error?.message ||
                  "Não foi possível concluir o cadastro.";

                if (
                  status === 409 &&
                  typeof mensagemErro === "string" &&
                  mensagemErro.toLowerCase().includes("e-mail")
                ) {
                  setMensagemErroCadastro(mensagemErro);
                  return;
                }

                Alert.alert(
                  "Erro",
                  mensagemErro
                );
              } finally {
                setIsCarregando(false);
              }
            }}
          >
            {({
            handleChange,
            handleBlur,
            handleSubmit,
            values,
            errors,
            touched,
            setFieldValue,
          }) => (
              <View className="w-full mt-8 flex flex-col">
                <Input
                  label="Time"
                  semMargem={true}
                  placeholder="Cadastre o nome do seu time"
                  onChangeText={handleChange("time")}
                  onBlur={handleBlur("time")}
                  value={values.time}
                  enterKeyHint="next"
                  returnKeyType="next"
                  onSubmitEditing={() => patronoRef.current?.focus()}
                />
                {errors.time && touched.time && (
                  <Text className="text-red-500">{errors.time}</Text>
                )}

                <View className="mt-4" />

                <Input
                  ref={patronoRef}
                  label="Patrono"
                  semMargem={true}
                  placeholder="Cadastre o nome do seu patrono"
                  onChangeText={handleChange("patrono")}
                  onBlur={handleBlur("patrono")}
                  value={values.patrono}
                  enterKeyHint="next"
                  returnKeyType="next"
                  onSubmitEditing={() => cepRef.current?.focus()}
                />
                {errors.patrono && touched.patrono && (
                  <Text className="text-red-500">{errors.patrono}</Text>
                )}

                <View className="mt-4" />

                <CampoCor
                  label="Cor predominante 1"
                  valor={values.cor1}
                  onPress={() => {
                    setCampoCorEditando("cor1");
                    setModalCorVisivel(true);
                  }}
                />
                {errors.cor1 && touched.cor1 && (
                  <Text className="text-red-500">{errors.cor1}</Text>
                )}

                <View className="mt-4" />

                <CampoCor
                  label="Cor predominante 2"
                  valor={values.cor2}
                  onPress={() => {
                    setCampoCorEditando("cor2");
                    setModalCorVisivel(true);
                  }}
                />
                {errors.cor2 && touched.cor2 && (
                  <Text className="text-red-500">{errors.cor2}</Text>
                )}

                <Modal
                  visible={modalCorVisivel}
                  transparent
                  animationType="slide"
                  onRequestClose={() => setModalCorVisivel(false)}
                >
                  <GestureHandlerRootView style={{ flex: 1 }}>
                    <Pressable
                      style={{
                        flex: 1,
                        justifyContent: "center",
                        alignItems: "center",
                        backgroundColor: "rgba(0,0,0,0.5)",
                      }}
                      onPress={() => setModalCorVisivel(false)}
                    >
                      <Pressable
                        onPress={(e) => e.stopPropagation()}
                        style={{
                          backgroundColor: "#333333",
                          borderRadius: 20,
                          padding: 24,
                          width: modalCorLargura,
                          height: modalCorAltura,
                        }}
                      >
                        <Text className="text-color-body font-urbanist text-lg font-medium mb-4 text-center">
                          {campoCorEditando === "cor1"
                            ? "Cor predominante 1"
                            : "Cor predominante 2"}
                        </Text>

                        <ColorPicker
                          value={values[campoCorEditando] || "#FFFFFF"}
                          onChangeJS={(cor) =>
                            setFieldValue(campoCorEditando, cor.hex)
                          }
                          style={{ flex: 1, width: "100%" }}
                        >
                          <Panel3
                            centerChannel="saturation"
                            style={{
                              width: "100%",
                              aspectRatio: 1,
                              borderRadius: 200,
                              alignSelf: "center",
                            }}
                          />

                          <View style={{ marginTop: 20 }} />

                          <BrightnessSlider
                            style={{ height: 24, borderRadius: 12 }}
                          />

                          <View style={{ marginTop: 16 }} />

                          <Preview
                            colorFormat="hex"
                            style={{ height: 44, borderRadius: 10 }}
                          />
                        </ColorPicker>

                        <View style={{ marginTop: 16 }} />

                        <Botao
                          texto="Fechar"
                          variant="primary"
                          estaSubmetendo={false}
                          onPress={() => setModalCorVisivel(false)}
                        />
                      </Pressable>
                    </Pressable>
                  </GestureHandlerRootView>
                </Modal>

                <View className="mt-4" />

                <SelectInput
                  label="Tipo de Sede/Campo (Refrência de busca)"
                  semMargem={true}
                  data={opcoesSede as any}
                  value={selectedSede}
                  onChange={setSelectedSede}
                  placeholder="Selecione uma sede"
                />

                <View className="mt-4" />

                <Input
                  ref={cepRef}
                  label="CEP"
                  semMargem={true}
                  placeholder="Insira seu CEP"
                  onChangeText={(text) => {
                    handleChange("cep")(text);
                    fetchCEPData(text);
                  }}
                  onBlur={handleBlur("cep")}
                  value={values.cep}
                  autoCapitalize="none"
                  enterKeyHint="next"
                  returnKeyType="next"
                  keyboardType="numeric"
                  onSubmitEditing={() => {
                    if (showLocationFields) {
                      numeroRef.current?.focus();
                    } else {
                      emailRef.current?.focus();
                    }
                  }}
                />
                {errors.cep && touched.cep && (
                  <Text className="text-red-500">{errors.cep}</Text>
                )}

                {showLocationFields && (
                  <>
                    <View className="mt-4" />
                    <Input
                      label="Estado"
                      semMargem={true}
                      placeholder=""
                      value={estado}
                      editable={false}
                    />

                    <View className="mt-4" />
                    <Input
                      label="Cidade"
                      semMargem={true}
                      placeholder=""
                      value={cidade}
                      editable={false}
                    />

                    <View className="mt-4" />
                    <Input
                      label="Bairro"
                      semMargem={true}
                      placeholder=""
                      value={bairro}
                      editable={false}
                    />

                    <View className="mt-4" />
                    <Input
                      label="Rua"
                      semMargem={true}
                      placeholder=""
                      value={rua}
                      editable={false}
                    />

                    <View className="mt-4" />
                    <Input
                      ref={numeroRef}
                      label="Número"
                      semMargem={true}
                      placeholder=""
                      onChangeText={handleChange("numero")}
                      onBlur={handleBlur("numero")}
                      value={values.numero}
                      autoCapitalize="none"
                      enterKeyHint="next"
                      returnKeyType="next"
                      keyboardType="numeric"
                      onSubmitEditing={() => complementoRef.current?.focus()}
                    />
                    {errors.numero && touched.numero && (
                      <Text className="text-red-500">{errors.numero}</Text>
                    )}

                    <View className="mt-4" />
                    <Input
                      ref={complementoRef}
                      label="Complemento"
                      semMargem={true}
                      placeholder=""
                      onChangeText={handleChange("complemento")}
                      onBlur={handleBlur("complemento")}
                      value={values.complemento}
                      enterKeyHint="next"
                      returnKeyType="next"
                      onSubmitEditing={() => emailRef.current?.focus()}
                    />
                  </>
                )}

                <View className="mt-4" />

                <SelectInput
                  label="Modalidade"
                  semMargem={true}
                  data={opcoesModalidade as any}
                  value={selectedModalidade as any}
                  onChange={setSelectedModalidade as any}
                  placeholder="Selecione uma modalidade"
                />

                <View className="mt-4" />

                <SelectInput
                  label="Categoria"
                  semMargem={true}
                  data={opcoesCategoria as any}
                  value={selectedCategoria as any}
                  onChange={setSelectedCategoria as any}
                  placeholder="Selecione a categoria"
                />

                <View className="mt-4" />

                <DisponibilidadeTimeInput
                  value={disponibilidade}
                  onChange={(value) => {
                    setDisponibilidade(value);
                    if (mensagemErroDisponibilidade) {
                      const proximaMensagem = validateTeamAvailability(value);
                      setMensagemErroDisponibilidade(proximaMensagem ?? "");
                    }
                  }}
                  errorMessage={mensagemErroDisponibilidade}
                />

                <View className="mt-4" />

                <Input
                  ref={telefoneRef}
                  label="Telefone"
                  semMargem={true}
                  placeholder="Cadastre seu telefone"
                  onChangeText={(text) =>
                    handleChange("telefone")(formatarTelefone(text))
                  }
                  onBlur={handleBlur("telefone")}
                  value={values.telefone}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                  enterKeyHint="next"
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                />
                {errors.telefone && touched.telefone && (
                  <Text className="text-red-500">{errors.telefone}</Text>
                )}

                <View className="mt-4" />

                <Input
                  ref={emailRef}
                  label="E-mail"
                  semMargem={true}
                  placeholder="Cadastre seu e-mail"
                  onChangeText={(text) => {
                    if (mensagemErroCadastro) {
                      setMensagemErroCadastro("");
                    }
                    handleChange("email")(text);
                  }}
                  onBlur={handleBlur("email")}
                  value={values.email}
                  autoCapitalize="none"
                  enterKeyHint="next"
                  returnKeyType="next"
                  onSubmitEditing={() => senhaRef.current?.focus()}
                />
                {errors.email && touched.email && (
                  <Text className="text-red-500">{errors.email}</Text>
                )}

                <View className="mt-4" />

                <Input
                  label="Senha"
                  semMargem={true}
                  placeholder="Cadastre sua senha"
                  onChangeText={handleChange("senha")}
                  onBlur={handleBlur("senha")}
                  onSubmitEditing={() => confirmarSenhaRef.current?.focus()}
                  value={values.senha}
                  secure
                  autoCapitalize="none"
                  enterKeyHint="next"
                  returnKeyType="next"
                  ref={senhaRef}
                />
                {errors.senha && touched.senha && (
                  <Text
                    className="text-red-500 flex flex-wrap"
                    style={{ marginBottom: 10 }}
                  >
                    {errors.senha}
                  </Text>
                )}

                <View className="mt-4" />

                <Input
                  label="Confirmar senha"
                  semMargem={true}
                  placeholder="Cadastre sua senha novamente"
                  onChangeText={handleChange("confirmarSenha")}
                  onBlur={handleBlur("confirmarSenha")}
                  onSubmitEditing={() => handleSubmit()}
                  value={values.confirmarSenha}
                  secure
                  autoCapitalize="none"
                  enterKeyHint="done"
                  returnKeyType="done"
                  ref={confirmarSenhaRef}
                />
                {errors.confirmarSenha && touched.confirmarSenha && (
                  <Text
                    className="text-red-500 flex flex-wrap"
                    style={{ marginBottom: 10 }}
                  >
                    {errors.confirmarSenha}
                  </Text>
                )}

                <TouchableOpacity
                  className="mt-10 flex flex-row justify-center items-center w-full gap-2"
                  onPress={selecionarLogo}
                >
                  <Entypo name="upload" size={20} color="#25C552" />
                  <Text className="font-urbanist text-brand-primary text-base font-medium">
                    {logoTime ? "Logo selecionada" : "Upload Logo do Time"}
                  </Text>
                </TouchableOpacity>

                {logoTime?.uri ? (
                  <View className="items-center mt-4">
                    <Image
                      source={{ uri: logoTime.uri }}
                      style={{ width: 90, height: 90, borderRadius: 12 }}
                    />
                  </View>
                ) : null}

                <View style={{ marginTop: 32 }} />

                {mensagemErroCadastro ? (
                  <Text className="text-red-500 text-center font-urbanist mb-3">
                    {mensagemErroCadastro}
                  </Text>
                ) : null}

                <Botao
                  estaSubmetendo={isCarregando}
                  texto={isCarregando ? "Cadastrando..." : "Cadastre-se"}
                  variant="primary"
                  onPress={() => handleSubmit()}
                />

                <View className="mt-10 flex flex-row justify-center items-center w-full gap-2 mb-10 ml-4">
                  <TouchableOpacity onPress={() => setTermosAceitos(!termosAceitos)}>
                    {termosAceitos ? (
                      <Feather name="check-square" size={24} color="white" />
                    ) : (
                      <Feather name="square" size={24} color="white" />
                    )}
                  </TouchableOpacity>

                  <View className="flex flex-row flex-wrap ">
                    <Text className="font-urbanist text-white text-base font-medium">
                      Li e aceito os{" "}
                    </Text>
                    <Text className="font-urbanist text-brand-primary text-base font-medium underline">
                      Termos de uso
                    </Text>
                    <Text className="font-urbanist text-white text-base font-medium">
                      {" "}e{" "}
                    </Text>
                    <Text className="font-urbanist text-brand-primary text-base font-medium underline">
                      Política de privacidade*
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </Formik>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
