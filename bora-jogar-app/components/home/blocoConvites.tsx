import { FontAwesome } from "@expo/vector-icons";
import React from "react";
import { View, Text, Image } from "react-native";
import HeaderBloco from "./headerBloco";

export default function BlocoConvites() {
    return (
        <View className='w-full h-min-[260px] bg-color-background rounded-xl shadow-current shadow-2xl px-4 pt-4'>
            {/* Header */}
            <HeaderBloco
                tipoBloco="Convites"
                onPress={() => {}}
            />

            {/* Imagem posicionada */}
            <View className='min-h-[120px] mt-4'>
                {/* Imagem do background */}
                <View className='absolute bottom-0 right-0'>
                    <Image 
                        source={require('./../../assets/images/home/bola.png')} // Your image
                        className='w-[140px] h-[140px]'
                        resizeMode="contain"
                    />
                </View>

                {/* Conteúdo */}
                <View className='flex flex-col gap-4 mb-6'>
                    <View className='items-center flex flex-row gap-2'> 
                        <FontAwesome name="soccer-ball-o" size={34} color={'white'} />
                        <Text className='text-color-body text-base font-normal font-urbanist'>Foguetes do Gramado FC</Text>
                    </View>
                    <View className='items-center flex flex-row gap-2'> 
                        <FontAwesome name="soccer-ball-o" size={34} color={'white'} />
                        <Text className='text-color-body text-base font-normal font-urbanist'>Foguetes do Gramado FC</Text>
                    </View>
                    <View className='items-center flex flex-row gap-2'> 
                        <FontAwesome name="soccer-ball-o" size={34} color={'white'} />
                        <Text className='text-color-body text-base font-normal font-urbanist'>Foguetes do Gramado FC</Text>
                    </View>
                </View>
            </View>
        </View>
    )
}