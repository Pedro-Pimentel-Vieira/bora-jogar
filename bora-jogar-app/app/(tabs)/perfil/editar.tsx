import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Formik, FormikProps } from "formik";
import * as Yup from "yup";
import * as ImagePicker from "expo-image-picker";
import { Feather, FontAwesome } from "@expo/vector-icons";

import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import Header from "@/components/header";
import Botao from "@/components/botao";
import Input from "@/components/input";
import SelectInput from "@/components/selectInput";

type DropdownItem = {
  label: string;
  value: number;
};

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

const validationSchema = Yup.object().shape({
  nomeTime: Yup.string().required("O nome do time é obrigatório"),
  email: Yup.string()
    .required("O e-mail é obrigatório")
    .email("Insira um e-mail válido"),
  senha: Yup.string(),
  confirmarSenha: Yup.string().when("senha", {
    is: (senha: string | undefined) => !!senha && senha.length > 0,
    then: (schema) =>
      schema
        .required("Confirme sua nova senha")
        .oneOf([Yup.ref("senha")], "As senhas devem ser iguais"),
    otherwise: (schema) => schema.notRequired(),
  }),
});

interface FormValues {
  nomeTime: string;
  email: string;
  senha: string;
  confirmarSenha: string;
}

const ROTA_PERFIL = "/(tabs)/perfil/page" as const;

export default function EditarPerfil() {
  const { user } = useAuth();
  const { team, fetchTeamResumo } = useTeam();

  const idTime = team?.ID_time;

  const teamCategoriaInicial = team?.ID_categoria ?? null;
  const teamModalidadeInicial = team?.ID_modalidades?.[0] ?? null;

  const [selectedModalidade, setSelectedModalidade] = useState<number | null>(
    teamModalidadeInicial
  );
  const [selectedCategoria, setSelectedCategoria] = useState<number | null>(
    teamCategoriaInicial
  );

  // Sincroniza os dropdowns quando o team termina de carregar.
  useEffect(() => {
    setSelectedCategoria(team?.ID_categoria ?? null);
    setSelectedModalidade(team?.ID_modalidades?.[0] ?? null);
  }, [team?.ID_categoria, team?.ID_modalidades]);

  const [imagemTemporaria, setImagemTemporaria] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [salvando, setSalvando] = useState(false);

  const formikRef = useRef<FormikProps<FormValues>>(null);
  const emailRef = useRef<TextInput>(null);
  const senhaRef = useRef<TextInput>(null);
  const confirmarSenhaRef = useRef<TextInput>(null);

  const fotoExibida = imagemTemporaria?.uri ?? team?.anexo?.public_url ?? null;

  const initialValues: FormValues = {
    nomeTime: team?.NM_time ?? "",
    email: user?.email ?? "",
    senha: "",
    confirmarSenha: "",
  };

  function voltarParaPerfil() {
    router.replace(ROTA_PERFIL);
  }

  function descartarAlteracoes() {
    setImagemTemporaria(null);
    setSelectedCategoria(team?.ID_categoria ?? null);
    setSelectedModalidade(team?.ID_modalidades?.[0] ?? null);
    formikRef.current?.resetForm({ values: initialValues });
    voltarParaPerfil();
  }

  async function selecionarFoto() {
    try {
      const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissao.granted) {
        Alert.alert(
          "Permissão necessária",
          "Permita o acesso à galeria para alterar a foto do time."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"] as any,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || result.assets.length === 0) return;

      // Apenas guarda no estado local — só sobe ao back quando salvar.
      setImagemTemporaria(result.assets[0]);
    } catch (error) {
      console.log("Erro ao selecionar imagem:", error);
      Alert.alert("Erro", "Não foi possível selecionar a imagem.");
    }
  }

  async function enviarFoto(
    idTimeAtual: number,
    asset: ImagePicker.ImagePickerAsset
  ) {
    const formData = new FormData();
    if (Platform.OS === "web" && (asset as any).file) {
      formData.append("foto", (asset as any).file);
    } else {
      formData.append("foto", {
        uri: asset.uri,
        name: asset.fileName || "logo-time.jpg",
        type: asset.mimeType || "image/jpeg",
      } as any);
    }

    await api.post(`/time/${idTimeAtual}/foto`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  }

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: "#333333" }}
      edges={["top"]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <Header
          titulo="Editar perfil"
          mostrarVoltar
          onPressVoltar={descartarAlteracoes}
        />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: 40,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Foto + ícone de edição */}
          <View className="items-center mt-2 mb-8">
            <View style={{ position: "relative" }}>
              {fotoExibida ? (
                <Image
                  source={{ uri: fotoExibida }}
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: 56,
                    borderWidth: 2,
                    borderColor: "#25C552",
                  }}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: 56,
                    backgroundColor: "#4F4F4F",
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 2,
                    borderColor: "#25C552",
                  }}
                >
                  <FontAwesome name="soccer-ball-o" size={52} color="#EDEDED" />
                </View>
              )}

              <TouchableOpacity
                onPress={selecionarFoto}
                disabled={salvando}
                accessibilityRole="button"
                accessibilityLabel="Editar foto do time"
                style={{
                  position: "absolute",
                  bottom: 0,
                  right: 0,
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: "#25C552",
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2,
                  borderColor: "#333333",
                }}
              >
                <Feather name="edit-2" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          <Formik<FormValues>
            innerRef={formikRef}
            initialValues={initialValues}
            enableReinitialize
            validationSchema={validationSchema}
            onSubmit={async (values, { setErrors }) => {
              if (!idTime) {
                Alert.alert(
                  "Erro",
                  "Não foi possível identificar o time atual."
                );
                return;
              }

              if (values.senha && values.senha !== values.confirmarSenha) {
                setErrors({ confirmarSenha: "As senhas devem ser iguais" });
                return;
              }

              try {
                setSalvando(true);

                const payload: Record<string, unknown> = {};

                if (values.nomeTime && values.nomeTime !== team?.NM_time) {
                  payload.NM_time = values.nomeTime;
                }
                if (values.email && values.email !== user?.email) {
                  payload.email = values.email;
                }
                if (values.senha) {
                  payload.senha = values.senha;
                  payload.confirmSenha = values.confirmarSenha;
                }
                if (
                  selectedCategoria &&
                  selectedCategoria !== teamCategoriaInicial
                ) {
                  payload.ID_categoria = selectedCategoria;
                }
                if (
                  selectedModalidade &&
                  selectedModalidade !== teamModalidadeInicial
                ) {
                  payload.ID_modalidades = [selectedModalidade];
                }

                const temCamposAlterados = Object.keys(payload).length > 0;

                if (!temCamposAlterados && !imagemTemporaria) {
                  Alert.alert("Sem alterações", "Nenhum campo foi modificado.");
                  return;
                }

                // 1º: foto (se houver imagem temporária)
                if (imagemTemporaria) {
                  try {
                    await enviarFoto(idTime, imagemTemporaria);
                  } catch (uploadError: any) {
                    console.log(
                      "Erro ao enviar foto:",
                      uploadError?.response?.data
                    );
                    Alert.alert(
                      "Erro ao enviar foto",
                      uploadError?.response?.data?.message ??
                        "Não foi possível atualizar a foto. Tente novamente."
                    );
                    return;
                  }
                }

                // 2º: demais campos via PATCH
                if (temCamposAlterados) {
                  await api.patch(`/time/${idTime}`, payload);
                }

                if (user?.ID_usuario) {
                  await fetchTeamResumo(user.ID_usuario);
                }

                setImagemTemporaria(null);

                Alert.alert("Sucesso", "Perfil atualizado com sucesso!", [
                  { text: "OK", onPress: voltarParaPerfil },
                ]);
              } catch (error: any) {
                console.log(
                  "Erro ao atualizar perfil:",
                  error?.response?.data ?? error?.message
                );
                Alert.alert(
                  "Erro ao salvar",
                  error?.response?.data?.message ??
                    "Não foi possível atualizar o perfil. Tente novamente."
                );
              } finally {
                setSalvando(false);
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
            }) => (
              <View>
                <Input
                  label="Nome do time"
                  semMargem
                  placeholder="Nome do time"
                  value={values.nomeTime}
                  onChangeText={handleChange("nomeTime")}
                  onBlur={handleBlur("nomeTime")}
                  enterKeyHint="next"
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                />
                {errors.nomeTime && touched.nomeTime ? (
                  <Text className="text-red-400 font-urbanist text-sm mt-1">
                    {errors.nomeTime}
                  </Text>
                ) : null}

                <View className="mt-4" />

                <Input
                  ref={emailRef}
                  label="E-mail"
                  semMargem
                  placeholder="seuemail@exemplo.com"
                  value={values.email}
                  onChangeText={handleChange("email")}
                  onBlur={handleBlur("email")}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  enterKeyHint="next"
                  returnKeyType="next"
                  onSubmitEditing={() => senhaRef.current?.focus()}
                />
                {errors.email && touched.email ? (
                  <Text className="text-red-400 font-urbanist text-sm mt-1">
                    {errors.email}
                  </Text>
                ) : null}

                <View className="mt-4" />

                <Input
                  ref={senhaRef}
                  label="Senha"
                  semMargem
                  placeholder="••••••••"
                  value={values.senha}
                  onChangeText={handleChange("senha")}
                  onBlur={handleBlur("senha")}
                  secure
                  autoCapitalize="none"
                  enterKeyHint="next"
                  returnKeyType="next"
                  onSubmitEditing={() => confirmarSenhaRef.current?.focus()}
                />

                <View className="mt-4" />

                <Input
                  ref={confirmarSenhaRef}
                  label="Confirmar senha"
                  semMargem
                  placeholder="••••••••"
                  value={values.confirmarSenha}
                  onChangeText={handleChange("confirmarSenha")}
                  onBlur={handleBlur("confirmarSenha")}
                  secure
                  autoCapitalize="none"
                  enterKeyHint="done"
                  returnKeyType="done"
                />
                {errors.confirmarSenha && touched.confirmarSenha ? (
                  <Text className="text-red-400 font-urbanist text-sm mt-1">
                    {errors.confirmarSenha}
                  </Text>
                ) : null}

                <View className="mt-4" />

                <SelectInput
                  label="Modalidade de jogo"
                  semMargem
                  data={opcoesModalidade as any}
                  value={selectedModalidade as any}
                  onChange={setSelectedModalidade as any}
                  placeholder="Selecione a modalidade"
                />

                <View className="mt-4" />

                <SelectInput
                  label="Categoria"
                  semMargem
                  data={opcoesCategoria as any}
                  value={selectedCategoria as any}
                  onChange={setSelectedCategoria as any}
                  placeholder="Selecione a categoria"
                />

                <View style={{ marginTop: 32 }} />

                <Botao
                  texto={salvando ? "Salvando..." : "Salvar alterações"}
                  variant="primary"
                  estaSubmetendo={salvando}
                  onPress={() => handleSubmit()}
                />

                <View style={{ marginTop: 12 }} />

                <Botao
                  texto="Cancelar"
                  variant="secondary"
                  estaSubmetendo={salvando}
                  onPress={descartarAlteracoes}
                />
              </View>
            )}
          </Formik>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
