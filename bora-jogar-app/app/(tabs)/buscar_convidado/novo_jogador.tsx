import React, { useRef, useState } from "react";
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
import { router, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Feather, FontAwesome } from "@expo/vector-icons";
import * as Yup from "yup";

import api from "@/services/axios";
import { mensagemErro } from "@/services/erros";
import Header from "@/components/header";
import Botao from "@/components/botao";
import Input from "@/components/input";

const ANO_ATUAL = new Date().getFullYear();

const schema = Yup.object({
  nome: Yup.string().required("Este campo é obrigatório"),
  email: Yup.string()
    .required("Este campo é obrigatório")
    .email("E-mail inválido"),
  cpf: Yup.string()
    .optional()
    .test("cpf-valido", "CPF inválido", (valor) => {
      if (!valor || valor.trim() === "") return true;
      const nums = valor.replace(/\D/g, "");
      if (nums.length !== 11 || /^(\d)\1+$/.test(nums)) return false;
      let soma = 0;
      for (let i = 0; i < 9; i++) soma += Number(nums[i]) * (10 - i);
      let r = (soma * 10) % 11;
      if (r === 10 || r === 11) r = 0;
      if (r !== Number(nums[9])) return false;
      soma = 0;
      for (let i = 0; i < 10; i++) soma += Number(nums[i]) * (11 - i);
      r = (soma * 10) % 11;
      if (r === 10 || r === 11) r = 0;
      return r === Number(nums[10]);
    }),
  dataNascimento: Yup.string()
    .required("Este campo é obrigatório")
    .matches(/^\d{2}\/\d{2}\/\d{4}$/, "Informe a data no formato DD/MM/AAAA")
    .test("data-valida", "Data de nascimento inválida", function (valor) {
      if (!valor) return true;
      const match = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!match) return true;

      const dia = Number(match[1]);
      const mes = Number(match[2]);
      const ano = Number(match[3]);

      if (mes < 1 || mes > 12) {
        return this.createError({ message: "Mês deve estar entre 01 e 12" });
      }

      if (ano < 1900 || ano > ANO_ATUAL) {
        return this.createError({
          message: `Ano deve estar entre 1900 e ${ANO_ATUAL}`,
        });
      }

      const diasNoMes = new Date(ano, mes, 0).getDate();
      if (dia < 1 || dia > diasNoMes) {
        return this.createError({
          message: `Dia deve estar entre 01 e ${diasNoMes} para o mês informado`,
        });
      }

      const dataInformada = new Date(ano, mes - 1, dia);
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      dataInformada.setHours(0, 0, 0, 0);
      if (dataInformada.getTime() > hoje.getTime()) {
        return this.createError({
          message: "Data de nascimento não pode ser no futuro",
        });
      }

      return true;
    }),
  numeroCamisa: Yup.string()
    .required("Este campo é obrigatório")
    .test("numero-valido", "Deve ser um número", (v) => !isNaN(Number(v))),
});

function mascararData(valor: string): string {
  const nums = valor.replace(/\D/g, "").slice(0, 8);
  if (nums.length <= 2) return nums;
  if (nums.length <= 4) return `${nums.slice(0, 2)}/${nums.slice(2)}`;
  return `${nums.slice(0, 2)}/${nums.slice(2, 4)}/${nums.slice(4)}`;
}

function parsearData(valor: string): Date | null {
  const partesBR = valor.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (partesBR) {
    const [, dia, mes, ano] = partesBR;
    const d = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
    if (!isNaN(d.getTime())) return d;
  }
  const d = new Date(valor);
  if (!isNaN(d.getTime())) return d;
  return null;
}

export default function NovoJogadorConvidado() {
  const { from, matchId } = useLocalSearchParams<{
    from: string;
    matchId: string;
  }>();

  const [imagemTemporaria, setImagemTemporaria] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});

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

  function mostrarErro(titulo: string, mensagem: string) {
    if (Platform.OS === "web") {
      window.alert(`${titulo}\n\n${mensagem}`);
    } else {
      Alert.alert(titulo, mensagem);
    }
  }

  async function validarDataNascimento() {
    if (!dataNascimento.trim()) return;
    try {
      await schema.validateAt("dataNascimento", { dataNascimento });
      setErros((prev) => {
        if (!prev.dataNascimento) return prev;
        const { dataNascimento: _removido, ...resto } = prev;
        return resto;
      });
    } catch (err) {
      if (err instanceof Yup.ValidationError) {
        setErros((prev) => ({ ...prev, dataNascimento: err.message }));
      }
    }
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
    } catch {
      Alert.alert("Erro", "Não foi possível selecionar a imagem.");
    }
  }

  async function criarJogadorConvidado() {
    setErros({});

    try {
      await schema.validate(
        { nome, email, cpf, dataNascimento, numeroCamisa },
        { abortEarly: false }
      );
    } catch (err: any) {
      if (err instanceof Yup.ValidationError) {
        const novosErros: Record<string, string> = {};
        err.inner.forEach((e) => {
          if (e.path) novosErros[e.path] = e.message;
        });
        setErros(novosErros);
        return;
      }
    }

    const dataConvertida = parsearData(dataNascimento.trim());
    if (!dataConvertida) {
      mostrarErro("Data inválida", "Informe a data de nascimento no formato DD/MM/AAAA.");
      return;
    }

    const partes = nome.trim().split(/\s+/);
    const NM_jogador = partes[0];
    const sobrenome = partes.slice(1).join(" ") || "";

    try {
      setSalvando(true);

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

      const idJogador = (resJogador.data as any)?.jogador?.ID_jogador ?? null;
      if (!idJogador) throw new Error("ID do jogador não retornado pela API.");

      let fotoUrl = "";
      if (imagemTemporaria) {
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
          fotoUrl = (resFoto.data as any)?.public_url ?? "";
        } catch {
          // foto falhou mas jogador foi criado — continua
        }
      }

      const destino =
        from === "confirmar"
          ? "/(tabs)/confirmar_partida/[id]"
          : "/(tabs)/registrar_partida/[id]";

      router.navigate({
        pathname: destino as any,
        params: {
          id: matchId,
          convidadoId: String(idJogador),
          convidadoNome: NM_jogador,
          convidadoSobrenome: sobrenome,
          convidadoPosicao: posicao.trim(),
          convidadoFoto: fotoUrl,
        },
      });
    } catch (error: any) {
      mostrarErro("Erro", mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <Header
          titulo="Novo jogador"
          mostrarVoltar
          onPressVoltar={() => router.back()}
        />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Foto */}
          <View className="items-center mt-2 mb-8">
            <View style={{ position: "relative" }}>
              {fotoExibida ? (
                <Image
                  source={{ uri: fotoExibida }}
                  style={{ width: 112, height: 112, borderRadius: 56, borderWidth: 2, borderColor: "#25C552" }}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={{
                    width: 112, height: 112, borderRadius: 56,
                    backgroundColor: "#4F4F4F", alignItems: "center", justifyContent: "center",
                    borderWidth: 2, borderColor: "#25C552",
                  }}
                >
                  <FontAwesome name="user" size={52} color="#EDEDED" />
                </View>
              )}
              <TouchableOpacity
                onPress={selecionarFoto}
                disabled={salvando}
                style={{
                  position: "absolute", bottom: 0, right: 0,
                  width: 36, height: 36, borderRadius: 18,
                  backgroundColor: "#25C552", alignItems: "center", justifyContent: "center",
                  borderWidth: 2, borderColor: "#333333",
                }}
              >
                <Feather name="edit-2" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Badge convidado */}
          <View style={{ alignItems: "center", marginBottom: 20 }}>
            <View style={{ backgroundColor: "#1A3A2A", borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: "#25C552", fontSize: 12, fontWeight: "700" }}>CONVIDADO</Text>
            </View>
          </View>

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
          {erros.nome && (
            <Text style={{ color: "#FF4444", fontSize: 12, marginTop: 4 }}>{erros.nome}</Text>
          )}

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
          {erros.email && (
            <Text style={{ color: "#FF4444", fontSize: 12, marginTop: 4 }}>{erros.email}</Text>
          )}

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
          {erros.cpf && (
            <Text style={{ color: "#FF4444", fontSize: 12, marginTop: 4 }}>{erros.cpf}</Text>
          )}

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
            onChangeText={(v) => setDataNascimento(mascararData(v))}
            onBlur={validarDataNascimento}
            keyboardType="numeric"
            maxLength={10}
            enterKeyHint="next"
            returnKeyType="next"
            onSubmitEditing={() => numeroCamisaRef.current?.focus()}
          />
          {erros.dataNascimento && (
            <Text style={{ color: "#FF4444", fontSize: 12, marginTop: 4 }}>{erros.dataNascimento}</Text>
          )}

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
          {erros.numeroCamisa && (
            <Text style={{ color: "#FF4444", fontSize: 12, marginTop: 4 }}>{erros.numeroCamisa}</Text>
          )}

          <View style={{ marginTop: 32 }} />

          <Botao
            texto={salvando ? "Criando..." : "Adicionar como convidado"}
            variant="primary"
            estaSubmetendo={salvando}
            onPress={criarJogadorConvidado}
          />

          <View style={{ marginTop: 12 }} />

          <Botao
            texto="Cancelar"
            variant="secondary"
            estaSubmetendo={false}
            onPress={() => router.back()}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
