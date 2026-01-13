import React from "react";
import { View, Text, TouchableOpacity, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Filtro from "../filtro";
import { Dislike, Like } from "./botoesCurtir";

export default function Matches() {
    return (
        <View>
            {/* Header */}
            <View className='w-full flex flex-row justify-between items-center px-4'>
                <Text className='text-color-body font-urbanist font-bold text-xl'>Encontrar adversários</Text>
                <TouchableOpacity onPress={() => {}}>
                    <Filtro/>
                </TouchableOpacity>
            </View>

            {/* Container do time */}
            <View className='mt-4 px-4'>
                <View className='relative w-full rounded-xl overflow-hidden' 
                    style={{ aspectRatio: 16/9, borderRadius: 16, overflow: 'hidden' }}
                >
                    <ImageBackground
                        source={require('./../../assets/images/home/flamengo.png')}
                        className='w-full h-full'
                        resizeMode="cover"
                    >
                        {/* Gradiente linear */}
                        <LinearGradient
                            colors={['transparent', '#090909']}
                            locations={[0.2, 1]}
                            style={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                height: '40%',
                                padding: 16,
                                justifyContent: 'flex-end',
                            }}
                        >
                            <View className='flex flex-col'>
                                <Text className='text-white text-base font-urbanist font-bold'>Flamengo</Text>
                                <Text className='text-sm font-urbanist font-normal text-white'>100 partidas realizadas</Text>
                            </View>
                        </LinearGradient>
                    </ImageBackground>
                </View>
            </View>

            {/* Like e Dislike */}
            <View className='flex flex-row items-center justify-center mt-6' style={{ gap: 35 }}>
                <TouchableOpacity onPress={() => {}}>
                    <Dislike/>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => {}}>
                    <Like/>
                </TouchableOpacity>
            </View>
        </View>
    )
}