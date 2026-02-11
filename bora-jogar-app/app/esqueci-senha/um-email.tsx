import Botao from "@/components/botao";
import Input from "@/components/input";
import PopUpPadrao from "@/components/popUp";
import TopoImagemNome from "@/components/topoImagemNome";
import Voltar from "@/components/voltar";
import api from "@/services/axios";
import { router } from "expo-router";
import { Formik } from "formik";
import React, { useState } from "react";
import { View, Text, KeyboardAvoidingView, ScrollView, Platform } from "react-native";
import * as Yup from "yup";

// Validação do e-mail
// O e-mail deve ser um string e deve ser obrigatório e deve ser um e-mail válido
const validationSchema = Yup.object().shape({
    email: Yup.string()
        .required('O e-mail é obrigatório')
        .email('Insira um e-mail válido')
});

// Tela de inserção do e-mail, é a primeira no fluxo do inserir minha senha
// Aqui é onde queremos validar o e-mail para enviar o código de confirmação
// O e-mail deve ser enviado para o servidor, e o servidor deve enviar o código de confirmação para o e-mail
export default function InserirEmail() {
    // State de carregamento
    const [carregandoEnvio, setCarregandoEnvio] = useState(false);
    const [isPostBom, setIsPostBom] = useState(false);

    // Controladores do modal
    const [isModalVisible, setIsModalVisible] = useState(false); // Estado para controlar a visibilidade do modal

    const toggleModal = () => {
        setIsModalVisible(!isModalVisible); // Alterna a visibilidade do modal
    };

    // Aqui é onde queremos validar o e-mail para enviar o código de confirmação
    // O e-mail deve ser enviado para o servidor, e o servidor deve enviar o código de confirmação para o e-mail
    async function esqueciSenha(values: { email: string }, setErrors: (erros: any) => void) {
        setCarregandoEnvio(true)
        try {
            const response = await api.patch('auth/recuperar-senha', values)
            console.log('E-mail de recuperação enviado com sucesso!', response.data);

            setIsPostBom(true);

            toggleModal(); // Mostra o modal de sucesso
            
        } catch (error: any) {

            if (error.response) {
                // Status 404 - E-mail não encontrado
                if (error.response.status === 404) {
                    setErrors({ email: 'E-mail não encontrado!'})
                } else if (error.response.status === 400) {
                    // Status 400 - E-mail inválido
                    setErrors({ email: 'E-mail inválido!' })
                } else if (error.response.status === 500) {
                    // Status 500 - Erro interno do servidor
                    setErrors({ email: 'Erro interno do servidor!' })
                } else {
                    // Outros erros
                    setErrors({ email: 'Erro ao enviar o e-mail de recuperação!' })
                }
            }

            setIsPostBom(false);
            console.error('Erro ao enviar o e-mail de recuperação:', error);
        } finally {
            setCarregandoEnvio(false);
        }
    }

    return ( 
        <KeyboardAvoidingView
            style={{ flex: 1, backgroundColor: '#333333' }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
            <ScrollView>
        
                <View className='w-screen h-screen' style={{ paddingHorizontal: 30}}>
                    <Voltar/>
                    <TopoImagemNome posicao="baixo" />

                    <Formik
                        initialValues={{ email: '' }}
                        onSubmit={async (values, { setErrors }) => {
                            await esqueciSenha(values, setErrors)
                        }} // onSubmit com os valores + o setErrors para manipularmos na função
                        validationSchema={validationSchema}
                    >
                        {({ handleChange, handleBlur, handleSubmit, values, errors }) => (
                            <View className="w-full">

                                <Input
                                    label="E-mail"
                                    placeholder="Insira seu e-mail cadastrado"
                                    onChangeText={handleChange('email')}
                                    onSubmitEditing={() => handleSubmit()} // Envia o formulário ao pressionar "Enter"
                                    onBlur={handleBlur('email')}
                                    value={values.email}   
                                    autoCapitalize="none" // Para não deixar a primeira letra maiúscula
                                /> 

                                {errors && (
                                    <Text className="text-red-500 flex flex-wrap">{errors.email}</Text>
                                )}

                                <View className="mt-12"/>

                                <Botao
                                    estaSubmetendo={carregandoEnvio}
                                    texto={carregandoEnvio ? 'Enviando...' : "Enviar código"}
                                    variant="primary"
                                    onPress={() => handleSubmit()}
                                />

                                <PopUpPadrao
                                    isVisible={isModalVisible}
                                    onPress={isPostBom ? 
                                        () => 
                                        router.push({
                                            pathname: '/esqueci-senha/dois-token',
                                            params: {
                                                email: values.email
                                            }
                                        })
                                        : () => {}
                                    }
                                    toggleModal={toggleModal}
                                    textoPopUp={isPostBom ? 'E-mail enviado com sucesso!' : 'Erro ao enviar o e-mail!'}
                                    textoBotao={isPostBom ? 'Ok' : 'Tente novamente!'}
                                />
                                
                            </View>
                        )}
                    </Formik>

                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    )
}