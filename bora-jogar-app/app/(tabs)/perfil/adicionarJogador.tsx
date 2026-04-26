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
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Feather, FontAwesome } from "@expo/vector-icons";

import Header from "@/components/header";
import Botao from "@/components/botao";
import Input from "@/components/input";

const ROTA_PERFIL = "/(tabs)/perfil/page" as const;

export default function AdicionarJogador() {
  const [imagemTemporaria, setImagemTemporaria] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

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

  function adicionarJogador() {
    // TODO: integrar com a API quando o endpoint estiver disponível.
    console.log("Novo jogador (placeholder):", {
      nome,
      email,
      cpf,
      posicao,
      instagram,
      dataNascimento,
      numeroCamisa,
      foto: imagemTemporaria?.uri ?? null,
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
            placeholder="Nome do jogador"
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
            placeholder="Data de nascimento do jogador"
            value={dataNascimento}
            onChangeText={setDataNascimento}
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
            texto="Adicionar Jogador"
            variant="primary"
            estaSubmetendo={false}
            onPress={adicionarJogador}
          />

          <View style={{ marginTop: 12 }} />

          <Botao
            texto="Cancelar"
            variant="secondary"
            estaSubmetendo={false}
            onPress={voltarParaPerfil}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
