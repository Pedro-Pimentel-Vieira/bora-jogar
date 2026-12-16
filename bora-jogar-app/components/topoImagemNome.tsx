import React from "react";
import { View, Image, Text } from "react-native";

// Componente de topo reutilizável para a tela de esqueci minha senha
// Componente feito para o login e o esqueci-minha-senha
interface TopoImagemNomeProps {
    posicao: string; // topo (login) ou baixo (esqueci-minha-senha)
}

// A variação dele é na imagem, que muda de acordo com a tela
// E na posição imagem-texto ou texto-imagem que muda para login e esqueci-minha-senha
export default function TopoImagemNome({posicao}: Readonly<TopoImagemNomeProps>) {
    if (posicao === 'topo') {
        return (
            <View className='justify-between items-center'>
                <Image
                    source={require('../assets/images/bora-jogar.png')}
                    className="max-w-md max-h-[353px]"
                    width={263}
                    height={202}
                />
                <Text className='color-brand-primary font-urbanist font-bold text-5xl'>Bora jogar</Text>
            </View>
        )
    } else {
        return (
            <View className='justify-center items-center'>
                <Text className='color-brand-primary font-urbanist font-bold text-5xl'>Bora jogar</Text>
                <Image
                    source={require('../assets/images/esqueciSenha.png')}
                    className="max-w-xs max-h-[220px] mt-10"
                    width={263}
                    height={202}
                />
            </View>
        )
    }
}