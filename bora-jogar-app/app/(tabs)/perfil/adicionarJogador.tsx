import React, { useRef, useState } from "react";
import {
  View,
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
import * as ImagePicker from "expo-image-picker";
import { Feather, FontAwesome } from "@expo/vector-icons";

import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import Header from "@/components/header";
import Botao from "@/components/botao";
import Input from "@/components/input";

const ROTA_PERFIL = "/(tabs)/perfil/page" as const;

function parsearData(valor: string): Date | null {
  // DD/MM/AAAA — usa Date.UTC para evitar desvio de fuso horário
  const partesBR = valor.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (partesBR) {
    const [, dia, mes, ano] = partesBR;
    const d = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
    if (!isNaN(d.getTime())) return d;
  }
  // Outros formatos (ex: "2000-01-01") — já são interpretados como UTC pelo spec
  const d = new Date(valor);
  if (!isNaN(d.getTime())) return d;
  return null;
}

export default function AdicionarJogador() {
  const { user } = useAuth();
  const { team, fetchTeamResumo } = useTeam();

  const [imagemTemporaria, setImagemTemporaria] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [salvando, setSalvando] = useState(false);

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [posicao, setPosicao] = useState("");
  const [instagram, setInstagram] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [numeroCamisa, setNumeroCamisa] = useState("");

  const emailRef = useRef<TextInput>(null);
  const cpfRef = useRef<TextInput>(null);
  const posicaoRef = useRef<TextInput>(null);
  const instagramRef = useRef<TextInput>(null);
  const dataNascimentoRef = useRef<TextInput>(null);
  const numeroCamisaRef = useRef<TextInput>(null);

  const fotoExibida = imagemTemporaria?.uri ?? null;

  function voltarParaPerfil() {
    router.replace(ROTA_PERFIL);
  }

  async function selecionarFoto() {
    try {
      const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissao.granted) {
        Alert.alert(
          "Permissão necessária",
          "Permita o acesso à galeria para escolher a foto do jogador."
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

      setImagemTemporaria(result.assets[0]);
    } catch (error) {
      console.log("Erro ao selecionar imagem:", error);
      Alert.alert("Erro", "Não foi possível selecionar a imagem.");
    }
  }

  async function adicionarJogador() {
    if (!nome.trim()) {
      Alert.alert("Campo obrigatório", "Informe o nome do jogador.");
      return;
    }
    if (!email.trim()) {
      Alert.alert("Campo obrigatório", "Informe o e-mail do jogador.");
      return;
    }
    if (!dataNascimento.trim()) {
      Alert.alert("Campo obrigatório", "Informe a data de nascimento.");
      return;
    }
    if (!numeroCamisa.trim()) {
      Alert.alert("Campo obrigatório", "Informe o número da camisa.");
      return;
    }
    if (isNaN(Number(numeroCamisa.trim()))) {
      Alert.alert("Campo inválido", "O número da camisa deve ser um número.");
      return;
    }
    if (!team?.ID_time) {
      Alert.alert("Erro", "Não foi possível identificar o time.");
      return;
    }

    const dataConvertida = parsearData(dataNascimento.trim());
    if (!dataConvertida) {
      Alert.alert(
        "Data inválida",
        "Informe a data de nascimento no formato DD/MM/AAAA."
      );
      return;
    }

    const partes = nome.trim().split(/\s+/);
    const NM_jogador = partes[0];
    const sobrenome = partes.slice(1).join(" ") || "";

    try {
      setSalvando(true);

      // Passo 1: criar jogador
      console.log(`[AdicionarJogador] Passo 1 — POST /usuario/jogador`, {
        NM_jogador,
        sobrenome,
        email: email.trim(),
        DT_nascimento: dataConvertida.toISOString(),
        N_camisa: Number(numeroCamisa),
      });
      const resJogador = await api.post("/usuario/jogador", {
        NM_jogador,
        sobrenome,
        email: email.trim(),
        ...(cpf.trim() ? { cpf: cpf.trim() } : {}),
        ...(instagram.trim() ? { URL_instagram: instagram.trim() } : {}),
        ...(posicao.trim() ? { posicao: posicao.trim() } : {}),
        DT_nascimento: dataConvertida.toISOString(),
        N_camisa: Number(numeroCamisa),
        media: 0,
      });
      console.log("[AdicionarJogador] Passo 1 — sucesso:", resJogador.data);

      const idJogador =
        resJogador.data?.jogador?.ID_jogador ?? null;
      if (!idJogador) {
        throw new Error("ID do jogador não retornado pela API.");
      }

      // Passo 2: vincular jogador ao time
      console.log(
        `[AdicionarJogador] Passo 2 — POST /time/${team.ID_time}/jogador/${idJogador}`
      );
      const resVinculo = await api.post(
        `/time/${team.ID_time}/jogador/${idJogador}`
      );
      console.log("[AdicionarJogador] Passo 2 — sucesso:", resVinculo.data);

      // Passo 3: upload de foto (se houver)
      if (imagemTemporaria) {
        console.log(
          `[AdicionarJogador] Passo 3 — POST /jogador/${idJogador}/foto`
        );
        try {
          const formData = new FormData();
          if (Platform.OS === "web" && (imagemTemporaria as any).file) {
            formData.append("foto", (imagemTemporaria as any).file);
          } else {
            formData.append("foto", {
              uri: imagemTemporaria.uri,
              name: imagemTemporaria.fileName || "foto-jogador.jpg",
              type: imagemTemporaria.mimeType || "image/jpeg",
            } as any);
          }
          const resFoto = await api.post(`/jogador/${idJogador}/foto`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          console.log("[AdicionarJogador] Passo 3 — sucesso:", resFoto.data);
        } catch (uploadError: any) {
          console.error(
            "[AdicionarJogador] Passo 3 — erro no upload:",
            JSON.stringify(uploadError?.response?.data ?? uploadError?.message ?? uploadError)
          );
          Alert.alert(
            "Jogador adicionado com aviso",
            uploadError?.response?.data?.message ??
              "O jogador foi criado, mas não foi possível enviar a foto."
          );
        }
      }

      // Passo 4: atualizar lista e navegar
      console.log("[AdicionarJogador] Passo 4 — fetchTeamResumo");
      if (user?.ID_usuario) {
        await fetchTeamResumo(user.ID_usuario);
      }
      console.log("[AdicionarJogador] Passo 4 — concluído, navegando para perfil");

      Alert.alert("Sucesso", "Jogador adicionado com sucesso!", [
        { text: "OK", onPress: voltarParaPerfil },
      ]);
    } catch (error: any) {
      console.error(
        "ERRO COMPLETO:",
        JSON.stringify(error?.response?.data ?? error?.message ?? error)
      );
      Alert.alert(
        "Erro",
        error?.response?.data?.message ??
          error?.message ??
          "Erro desconhecido ao adicionar jogador"
      );
    } finally {
      setSalvando(false);
    }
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
          titulo="Adicionar jogadores"
          mostrarVoltar
          onPressVoltar={voltarParaPerfil}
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
                  <FontAwesome name="user" size={52} color="#EDEDED" />
                </View>
              )}

              <TouchableOpacity
                onPress={selecionarFoto}
                disabled={salvando}
                activeOpacity={salvando ? 1 : 0.7}
                accessibilityRole="button"
                accessibilityLabel="Editar foto do jogador"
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

          {/* Formulário */}
          <Input
            label="Nome"
            semMargem
            placeholder="Nome e sobrenome do jogador"
            value={nome}
            onChangeText={setNome}
            enterKeyHint="next"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
          />

          <View className="mt-4" />

          <Input
            ref={emailRef}
            label="E-mail"
            semMargem
            placeholder="email_aqui@gmail.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            enterKeyHint="next"
            returnKeyType="next"
            onSubmitEditing={() => cpfRef.current?.focus()}
          />

          <View className="mt-4" />

          <Input
            ref={cpfRef}
            label="CPF"
            semMargem
            placeholder="CPF do jogador"
            value={cpf}
            onChangeText={setCpf}
            keyboardType="numeric"
            enterKeyHint="next"
            returnKeyType="next"
            onSubmitEditing={() => posicaoRef.current?.focus()}
          />

          <View className="mt-4" />

          <Input
            ref={posicaoRef}
            label="Posição"
            semMargem
            placeholder="Posição do jogador"
            value={posicao}
            onChangeText={setPosicao}
            enterKeyHint="next"
            returnKeyType="next"
            onSubmitEditing={() => instagramRef.current?.focus()}
          />

          <View className="mt-4" />

          <Input
            ref={instagramRef}
            label="Instagram"
            semMargem
            placeholder="Instagram do jogador"
            value={instagram}
            onChangeText={setInstagram}
            autoCapitalize="none"
            enterKeyHint="next"
            returnKeyType="next"
            onSubmitEditing={() => dataNascimentoRef.current?.focus()}
          />

          <View className="mt-4" />

          <Input
            ref={dataNascimentoRef}
            label="Data de nascimento"
            semMargem
            placeholder="DD/MM/AAAA"
            value={dataNascimento}
            onChangeText={setDataNascimento}
            keyboardType="numeric"
            enterKeyHint="next"
            returnKeyType="next"
            onSubmitEditing={() => numeroCamisaRef.current?.focus()}
          />

          <View className="mt-4" />

          <Input
            ref={numeroCamisaRef}
            label="Número da camisa"
            semMargem
            placeholder="Camisa do jogador"
            value={numeroCamisa}
            onChangeText={setNumeroCamisa}
            keyboardType="numeric"
            enterKeyHint="done"
            returnKeyType="done"
          />

          <View style={{ marginTop: 32 }} />

          <Botao
            texto={salvando ? "Adicionando..." : "Adicionar Jogador"}
            variant="primary"
            estaSubmetendo={salvando}
            onPress={adicionarJogador}
          />

          <View style={{ marginTop: 12 }} />

          <Botao
            texto="Cancelar"
            variant="secondary"
            estaSubmetendo={salvando}
            onPress={voltarParaPerfil}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
