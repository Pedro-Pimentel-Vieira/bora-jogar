import React, { useEffect } from "react";
import { View, Text, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Touchable } from "react-native";
import Feather from '@expo/vector-icons/Feather';
import ProximoJogo from "@/components/home/proximoJogo";
import { FontAwesome } from "@expo/vector-icons";
import BlocoConvites from "@/components/home/blocoConvites";
import BlocoEstatisticas from "@/components/home/blocoEstatisticas";
import Matches from "@/components/home/match";
import UltimoJogo from "@/components/home/ultimoJogo";
import { router } from "expo-router";
import { useAuth } from "@/context/authContext";

// Tela inicial para a pessoa ir para o login ou cadastro
// Será, posteriormente, adicionado um if logado para mandar a pessoa pra home
export default function TelaInicial() {
    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1, backgroundColor: '#333333' }}
        >
            <ScrollView
                contentContainerStyle={{ flexGrow: 1 }}
                showsVerticalScrollIndicator={true}
                showsHorizontalScrollIndicator={false}
            >
                <View style={{ paddingHorizontal: 20, paddingTop: 32, paddingBottom: 40 }}>
                    {/* Topo com logo, nome do time e notificações */}
                    <View className='flex flex-row justify-between items-center'>
                        <View className='flex flex-row gap-4 items-center'>
                            <FontAwesome name="user-circle-o" size={38} color={'white'} />
                            <Text className='text-color-body font-urbanist font-normal text-lg'>Tempestade Azul FC</Text>
                        </View>
                        <TouchableOpacity onPress={() => { router.push('/(tabs)/notificacoes/page') }}> 
                            {/* Ícone de notificação */}
                            <Feather name='bell' size={24} color={'white'}/>
                        </TouchableOpacity>
                    </View>

                    {/* Bloco de próximo jogo */}
                    <View className='mt-8 gap-4'>
                        <ProximoJogo 
                            data={"2023-03-11T12:00:00Z"} 
                            nomeTime1={"Tempestade Azul FC"} 
                            nomeTime2={"Leões da Vila FC"} 
                            participantes={12}            
                        />

                        {/* Bloco de convites */}
                        <View className='mt-2'/>
                        <BlocoConvites/>


                        {/* Bloco de estatísticas */}
                        <View className='mt-2'/>
                        <BlocoEstatisticas/>


                        {/* Bloco de achar adversários */}
                        <View className='mt-2'/>
                        <Matches/>

                        {/* Bloco de últimos jogos (últimos 2) */}
                        <Text className='text-color-body font-urbanist font-bold text-xl'>Últimos jogos</Text>

                        <UltimoJogo
                            data={"2025-06-11T12:00:00Z"}
                            nomeTime1={"Tempestade Azul FC"}
                            nomeTime2={"Leões da Vila FC"}
                            participantes={12} 
                            golsTimeUm={7} 
                            golsTimeDois={1} 
                            verMais={() => {}}
                        />

                        <TouchableOpacity onPress={() => router.replace('/_sitemap')}>
                            <Text>Voltar</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    )
}