import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { Feather, FontAwesome } from "@expo/vector-icons";

import api from "@/services/axios";
import { mensagemErro } from "@/services/erros";
import { useTeam } from "@/context/teamContext";
import Header from "@/components/header";
import Botao from "@/components/botao";
import Input from "@/components/input";
import { JogadorData } from "@/components/convites/blocoJogador";

interface JogadorDetalhe extends JogadorData {
  cpf?: string | null;
  URL_instagram?: string | null;
  DT_nascimento?: string;
  N_camisa?: number | null;
}

const ROTA_PERFIL = "/(tabs)/perfil/page" as const;

function mascararData(valor: string): string {
  const nums = valor.replace(/\D/g, "").slice(0, 8);
  if (nums.length <= 2) return nums;
  if (nums.length <= 4) return `${nums.slice(0, 2)}/${nums.slice(2)}`;
  return `${nums.slice(0, 2)}/${nums.slice(2, 4)}/${nums.slice(4)}`;
}

function formatarDataParaExibicao(valor?: string): string {
  if (!valor) return "";
  const data = new Date(valor);
  if (isNaN(data.getTime())) return "";
  const dia = String(data.getUTCDate()).padStart(2, "0");
  const mes = String(data.getUTCMonth() + 1).padStart(2, "0");
  const ano = data.getUTCFullYear();
  return `${dia}/${mes}/${ano}`;
}

function parsearData(valor: string): Date | null {
  const partesBR = valor.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (partesBR) {
    const [, dia, mes, ano] = partesBR;
    const d = new Date(Date.UTC(Number(ano), Number(mes) - 1, Number(dia)));
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

function validarDataNascimento(valor: string): string | null {
  const match = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return "Informe a data no formato DD/MM/AAAA";

  const dia = Number(match[1]);
  const mes = Number(match[2]);
  const ano = Number(match[3]);
  const anoAtual = new Date().getFullYear();

  if (mes < 1 || mes > 12) return "Mês deve estar entre 01 e 12";
  if (ano < 1900 || ano > anoAtual) return `Ano deve estar entre 1900 e ${anoAtual}`;

  const diasNoMes = new Date(ano, mes, 0).getDate();
  if (dia < 1 || dia > diasNoMes) {
    return `Dia deve estar entre 01 e ${diasNoMes} para o mês informado`;
  }

  const dataInformada = new Date(ano, mes - 1, dia);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  dataInformada.setHours(0, 0, 0, 0);
  if (dataInformada.getTime() > hoje.getTime()) {
    return "Data de nascimento não pode ser no futuro";
  }

  return null;
}

export default function DetalheJogador() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const idJogador = Number(id);
  const { team } = useTeam();
  const queryClient = useQueryClient();

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [foto, setFoto] = useState<string | null>(null);
  const [imagemNova, setImagemNova] = useState<ImagePicker.ImagePickerAsset | null>(null);

  const [nome, setNome] = useState("");
  const [sobrenome, setSobrenome] = useState("");
  const [posicao, setPosicao] = useState("");
  const [cpf, setCpf] = useState("");
  const [instagram, setInstagram] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [numeroCamisa, setNumeroCamisa] = useState("");
  const [erroDataNascimento, setErroDataNascimento] = useState("");

  const sobrenomeRef = useRef<TextInput>(null);
  const posicaoRef = useRef<TextInput>(null);
  const cpfRef = useRef<TextInput>(null);
  const instagramRef = useRef<TextInput>(null);
  const dataNascimentoRef = useRef<TextInput>(null);
  const numeroCamisaRef = useRef<TextInput>(null);

  function voltarParaPainel() {
    router.replace(ROTA_PERFIL);
  }

  useEffect(() => {
    async function carregarJogador() {
      try {
        setCarregando(true);
        const response = await api.get<JogadorDetalhe>(`/jogador/${idJogador}`);
        const jogador = response.data;
        setFoto(jogador.foto ?? null);
        setNome(jogador.NM_jogador ?? "");
        setSobrenome(jogador.sobrenome ?? "");
        setPosicao(jogador.posicao ?? "");
        setCpf(jogador.cpf ?? "");
        setInstagram(jogador.URL_instagram ?? "");
        setDataNascimento(formatarDataParaExibicao(jogador.DT_nascimento));
        setNumeroCamisa(jogador.N_camisa != null ? String(jogador.N_camisa) : "");
      } catch (error) {
        console.log("Erro ao carregar jogador:", error);
        Alert.alert("Erro", "Não foi possível carregar os dados do jogador.");
      } finally {
        setCarregando(false);
      }
    }

    if (idJogador) {
      carregarJogador();
    }
  }, [idJogador]);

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

      setImagemNova(result.assets[0]);
    } catch (error) {
      console.log("Erro ao selecionar imagem:", error);
      Alert.alert("Erro", "Não foi possível selecionar a imagem.");
    }
  }

  function aoSairDataNascimento() {
    if (!dataNascimento.trim()) {
      setErroDataNascimento("");
      return;
    }
    setErroDataNascimento(validarDataNascimento(dataNascimento.trim()) ?? "");
  }

  async function salvar() {
    if (!nome.trim() || !sobrenome.trim()) {
      Alert.alert("Erro", "Nome e sobrenome são obrigatórios.");
      return;
    }

    let dataConvertida: Date | null = null;
    if (dataNascimento.trim()) {
      const erroData = validarDataNascimento(dataNascimento.trim());
      if (erroData) {
        setErroDataNascimento(erroData);
        Alert.alert("Data inválida", erroData);
        return;
      }
      dataConvertida = parsearData(dataNascimento.trim());
    }

    try {
      setSalvando(true);

      const payload: Record<string, unknown> = {
        NM_jogador: nome.trim(),
        sobrenome: sobrenome.trim(),
        posicao: posicao.trim(),
      };
      if (cpf.trim()) payload.cpf = cpf.trim();
      if (instagram.trim()) payload.URL_instagram = instagram.trim();
      if (numeroCamisa.trim() && !isNaN(Number(numeroCamisa))) {
        payload.N_camisa = Number(numeroCamisa);
      }
      if (dataConvertida) payload.DT_nascimento = dataConvertida.toISOString();

      await api.patch(`/jogador/${idJogador}`, payload);

      let novaFoto = foto;
      if (imagemNova) {
        const formData = new FormData();
        if (Platform.OS === "web" && (imagemNova as any).file) {
          formData.append("foto", (imagemNova as any).file);
        } else {
          formData.append("foto", {
            uri: imagemNova.uri,
            name: imagemNova.fileName || "foto-jogador.jpg",
            type: imagemNova.mimeType || "image/jpeg",
          } as any);
        }
        const resFoto = await api.post(`/jogador/${idJogador}/foto`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        novaFoto = (resFoto.data as any)?.public_url ?? novaFoto;
        setFoto(novaFoto);
        setImagemNova(null);
      }

      if (team?.ID_time) {
        queryClient.setQueryData<JogadorData[]>(
          ["perfil-jogadores", team.ID_time],
          (prev) =>
            (prev ?? []).map((j) =>
              j.ID_jogador === idJogador
                ? {
                    ...j,
                    NM_jogador: nome.trim(),
                    sobrenome: sobrenome.trim(),
                    posicao: posicao.trim() || null,
                    foto: novaFoto,
                  }
                : j
            )
        );
      }

      Alert.alert("Sucesso", "Jogador atualizado com sucesso!", [
        { text: "OK", onPress: voltarParaPainel },
      ]);
    } catch (error: any) {
      console.log("Erro ao salvar jogador:", error);
      Alert.alert("Erro", mensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  const fotoExibida = imagemNova?.uri ?? foto;

  if (carregando) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#16a34a" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <Header titulo="Dados do jogador" mostrarVoltar onPressVoltar={voltarParaPainel} />

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: 100,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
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
                    borderColor: "#16a34a",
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
                    borderColor: "#16a34a",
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
                  backgroundColor: "#16a34a",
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

          <Input
            label="Nome"
            semMargem
            placeholder="Nome do jogador"
            value={nome}
            onChangeText={setNome}
            enterKeyHint="next"
            returnKeyType="next"
            onSubmitEditing={() => sobrenomeRef.current?.focus()}
          />

          <View className="mt-4" />

          <Input
            ref={sobrenomeRef}
            label="Sobrenome"
            semMargem
            placeholder="Sobrenome do jogador"
            value={sobrenome}
            onChangeText={setSobrenome}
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
            onChangeText={(v) => {
              setDataNascimento(mascararData(v));
              if (erroDataNascimento) setErroDataNascimento("");
            }}
            onBlur={aoSairDataNascimento}
            keyboardType="numeric"
            maxLength={10}
            enterKeyHint="next"
            returnKeyType="next"
            onSubmitEditing={() => numeroCamisaRef.current?.focus()}
          />
          {erroDataNascimento && (
            <Text style={{ color: "#FF4444", fontSize: 12, marginTop: 4 }}>
              {erroDataNascimento}
            </Text>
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

          <View style={{ marginTop: 32 }} />

          <Botao
            texto={salvando ? "Salvando..." : "Salvar"}
            variant="primary"
            estaSubmetendo={salvando}
            onPress={salvar}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
