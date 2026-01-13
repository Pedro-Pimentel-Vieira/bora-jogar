import Botao from "@/components/botao";
import TopoImagemNome from "@/components/topoImagemNome";
import { Link, router } from "expo-router";
import React from "react";
import { View, Text } from "react-native";

// Tela inicial para a pessoa ir para o login ou cadastro
// Será, posteriormente, adicionado um if logado para mandar a pessoa pra home
export default function TelaInicial() {
    return (
        <View className='w-full h-full justify-between' style={{ paddingHorizontal: 20, paddingTop: 32, paddingBottom: 120 }}>
          {/* Topo da página com nome e foto (nome vem antes) */}
          <TopoImagemNome posicao={"topo"}/> 

          {/* Botões da página (login) ou (cadastro) */}
          <View className='flex flex-col justify-center items-center' style={{ paddingTop: 96, gap: 16 }}>
            <Botao 
              texto={"Fazer login"} 
              variant='primary'
              onPress={() => router.push('/login/logar')} 
              estaSubmetendo={false} // está sempre habilitado
            /> 
            <Text className='font-urbanist font-bold text-base text-color-body'>ou</Text>
            <Botao 
              texto={"Cadastre-se"} 
              variant="tertiary"
              onPress={() => {}} 
              estaSubmetendo={false} // está sempre habilitado
            />
            <Link
              href='/(SignIn)/home/page'>
                <Text>Home</Text>
              </Link>
          </View>
        </View>
    )
}