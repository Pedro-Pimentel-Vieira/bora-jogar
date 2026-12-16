import Botao from "@/components/botao";
import TopoImagemNome from "@/components/topoImagemNome";
import { useAuth } from "@/context/authContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Link, router } from "expo-router";
import React, { useEffect } from "react";
import { Text, View } from "react-native";

// Tela inicial para a pessoa ir para o login ou cadastro
// Sera, posteriormente, adicionado um if logado para mandar a pessoa pra home
export default function TelaInicial() {
  async function resgatarUsuario() {
    try {
      const token = await AsyncStorage.getItem("@BoraJogar:token");
      return token;
    } catch (error) {
      console.error("Erro ao resgatar usuario:", error);
      return null;
    }
  }

  useEffect(() => {
    resgatarUsuario().then((token) => {
      if (token) {
        router.replace("/(tabs)/home/page");
      }
    });
  }, []);

  return (
    <View
      className="w-full h-full justify-between"
      style={{ paddingHorizontal: 20, paddingTop: 32, paddingBottom: 120 }}
    >
      {/* Topo da pagina com nome e foto (nome vem antes) */}
      <TopoImagemNome posicao={"topo"} />

      {/* Botoes da pagina (login) ou (cadastro) */}
      <View
        className="flex flex-col justify-center items-center"
        style={{ paddingTop: 96, gap: 16 }}
      >
        <Botao
          texto={"Fazer login"}
          variant="primary"
          onPress={() => router.push("/login/logar")}
          estaSubmetendo={false}
        />
        <Text className="font-urbanist font-bold text-base text-color-body">
          ou
        </Text>
        <Botao
          texto={"Cadastre-se"}
          variant="tertiary"
          onPress={() => router.push("/cadastro/time")}
          estaSubmetendo={false}
        />
      </View>
    </View>
  );
}
