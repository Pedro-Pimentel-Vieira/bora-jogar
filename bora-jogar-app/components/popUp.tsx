import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Modal from 'react-native-modal'; // Importando o Modal do react-native-modal
import Linha from "./linha";

interface PopUpPadraoProps {
    isVisible: boolean; // Estado de visibilidade do modal
    toggleModal: () => void; // Função para alternar a visibilidade do modal
    textoPopUp: string; // Texto a ser exibido no pop-up
    textoBotao: string; // Texto do botão de ação no pop-up
    onPress: () => void; // rota para qual vamos ao fechar o modal (caso o post seja bom!)
}

// Componente de pop-up padrão para mensagens de erro ou sucesso
// Ele recebe um estado de visibilidade, uma função para alternar a visibilidade, o texto do pop-up e o texto do botão
export default function PopUpPadrao({ isVisible, toggleModal, textoPopUp, textoBotao, onPress }: Readonly<PopUpPadraoProps> ) {
    return (
        <Modal 
            isVisible={isVisible} // O modal deve ser controlado por um estado externo
            onBackdropPress={toggleModal} // Fecha o modal ao clicar fora dele
            onBackButtonPress={toggleModal} // Fecha o modal ao pressionar o botão de voltar
            animationIn="slideInUp" // Animação de entrada do modal
            animationOut="slideOutDown" // Animação de saída do modal
            backdropOpacity={0.5} // Opacidade do fundo quando o modal está aberto
        >
            <View
                style={{
                    backgroundColor: '#333333',
                    borderRadius: 8,
                    padding: 32,
                    maxWidth: '100%',
                    alignSelf: 'center',
                }}
            >
                <View className="justify-center items-center">
                    <Text className='font-urbanist text-sm text-color-body text-center'>{textoPopUp}</Text>
                    <Linha/>
                    <TouchableOpacity onPress={() => {
                        toggleModal();
                        onPress();
                    }} className='w-full justify-center items-center'>
                        <Text className='color-brand-primary font-urbanist font-medium text-sm'>{textoBotao}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    )
}