import Botao from "@/components/botao";
import Input from "@/components/input";
import PopUpPadrao from "@/components/popUp";
import TopoImagemNome from "@/components/topoImagemNome";
import Voltar from "@/components/voltar";
import api from "@/services/axios";
import { router, useLocalSearchParams } from "expo-router";
import { Formik } from "formik";
import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, TextInput, View, Text, Platform } from "react-native";
import * as Yup from "yup";

// Validação da nova senha
// A senha deve ter pelo menos 8 caracteres, conter pelo menos uma letra, um número e um caractere especial
// A confirmação de senha deve ser obrigatória e deve ser igual à senha
const validationSchema = Yup.object().shape({
    senha: Yup.string()
        .required('A senha é obrigatória')
        .min(8, 'A senha deve ter pelo menos 8 caracteres')
        .matches(/[a-zA-Z]/, 'A senha deve conter pelo menos uma letra')
        .matches(/\d/, 'A senha deve conter pelo menos um número')
        .matches(/[!@#$%^&*]/, 'A senha deve conter pelo menos um caractere especial'),
    confirmarSenha: Yup.string()
        .required('A confirmação de senha é obrigatória')
        .oneOf([Yup.ref('senha')], 'As senhas devem ser iguais')
});

// Tela de inserção da nova senha, é a terceira no fluxo do inserir minha senha
// Aqui é onde queremos validar a nova senha e a confirmação de senha
export default function InserirNovaSenha() {
    const [isCarregando, setIsCarregando] = useState(false) // Inicializador de carregamento
    const [isPostBom, setIsPostBom] = useState(false); // Estado para ver se o post é bom e setar a mensagem no popUp

    // Controladores do mesmo modal para o sucesso na troca da senha
    const [isModalVisible, setIsModalVisible] = useState(false); // Estado para controlar a visibilidade do modal

    const toggleModal = () => {
        setIsModalVisible(!isModalVisible); // Alterna a visibilidade do modal
    }

    // Referenciador
    const confirmarSenhaRef = useRef<TextInput>(null);

    // Checando se temos o token enviado na rota 2 para validação. Precisamos dele para saber quem validamos 
    // E para a rota 
    const { token } = useLocalSearchParams();

    // Função de trocar senha
    const criarNovaSenha = async (values: {
        senha: string;
        confirmarSenha: string
    }, setErrors: (erros: any) => void
    ) => {
        setIsCarregando(true);

        try {
            const response = await api.patch(
                `auth/recuperar-senha/validar-token/${token}`,
                {
                    hash_senha: values.senha,
                }
            );
            console.log('Senha alterada com sucesso.', response.data);

            setIsPostBom(true)
            toggleModal();
            
        } catch (error) {
            setIsPostBom(false)
            setIsModalVisible(true)
            setErrors({ email: 'Erro ao alterar senha!' })
            console.error('Erro ao alterar senha: ', error)
        } finally {
            setIsCarregando(false);
        }
    }

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1, backgroundColor: '#333333' }}
        >
            <ScrollView>

                <View className='w-screen h-screen' style={{ paddingHorizontal: 30}}>
                    
                    <Voltar/>
                    <TopoImagemNome posicao="baixo" />

                    <Formik
                        initialValues={{ senha: '', confirmarSenha: '' }}
                        onSubmit={async (values, { setErrors }) => {
                            await criarNovaSenha(values, setErrors)
                        }}
                        validationSchema={validationSchema}
                    >
                        {({ handleChange, handleBlur, handleSubmit, values, errors, setErrors }) => (
                            <View className="w-full">

                                <Input
                                    label="Nova senha"
                                    placeholder="Insira sua nova senha"
                                    onChangeText={handleChange('senha')}
                                    onBlur={handleBlur('senha')}
                                    value={values.senha}   
                                    secure
                                    autoCapitalize="none"  
                                    enterKeyHint="next"
                                    returnKeyType="next"
                                    onSubmitEditing={() => confirmarSenhaRef.current?.focus()} // vai para o próximo input
                                />

                                {errors && (
                                    <Text className="text-red-500 flex flex-wrap" style={{marginBottom: 10}}>{errors.senha}</Text>
                                )}

                                <Input
                                    label="Confirme a nova senha"
                                    placeholder="Confirme sua nova senha"
                                    onChangeText={handleChange('confirmarSenha')}
                                    onBlur={handleBlur('confirmarSenha')}
                                    onSubmitEditing={() => handleSubmit()}
                                    value={values.confirmarSenha}   
                                    secure      
                                    autoCapitalize="none"
                                    enterKeyHint="done"
                                    returnKeyType="done"
                                    ref={confirmarSenhaRef} // aplica a ref aqui
                                /> 

                                {errors && (
                                    <Text className="text-red-500 flex flex-wrap">{errors.confirmarSenha}</Text>
                                )}

                                <View className="mt-12"/>

                                <Botao
                                    estaSubmetendo={isCarregando}
                                    texto={isCarregando ? "Trocando senha..." : "Concluir"}
                                    variant="primary"
                                    onPress={() => handleSubmit()}
                                />
                                
                            </View>
                        )}
                    </Formik>

                    <PopUpPadrao
                        isVisible={isModalVisible} 
                        toggleModal={toggleModal} 
                        onPress={isPostBom ? () => router.push('/') : () => {}}
                        textoPopUp={isPostBom ? 'Senha alterada com sucesso!' : 'Erro ao alterar a senha'}
                        textoBotao={isPostBom ? 'Ok' : 'Tente novamente!'}
                    />

                </View>

            </ScrollView>
        </KeyboardAvoidingView>
    )
}