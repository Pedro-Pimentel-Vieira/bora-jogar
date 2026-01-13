import React from "react";
import { View } from "react-native";
import HeaderBloco from "./headerBloco";
import QuadradoEstatistico from "./quadradoEstatistico";
import ImagemEstatistica from "./imagemEstatistica";

export default function BlocoEstatisticas() {
    return (
            <View className='w-full h-min-[300px] bg-color-background rounded-xl l shadow-current shadow-2xl  px-4 pt-4'>
                <HeaderBloco
                    tipoBloco="Estatísticas"
                    onPress={() => {}}
                />
                <View className='flex flex-row justify-between items-center mb-8 mt-6'>
                    <View className='flex-1'>  
                        <ImagemEstatistica/>
                    </View>
                    <View className='flex flex-row flex-wrap gap-2 w-1/2'>
                        <QuadradoEstatistico tipoEstatistica="Partidas" numero={'09'}/>
                        <QuadradoEstatistico tipoEstatistica="Gols" numero={'12'}/>
                        <QuadradoEstatistico tipoEstatistica="Vitórias" numero={'07'}/>
                        <QuadradoEstatistico tipoEstatistica="Assist." numero={'12'}/>
                    </View>
                </View>
            </View>
    )
}