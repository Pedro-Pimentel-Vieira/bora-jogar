import Botao from "@/components/botao";
import Input from "@/components/input";
import TopoImagemNome from "@/components/topoImagemNome";
import Voltar from "@/components/voltar";
import React, { useState } from "react";
import { KeyboardAvoidingView, ScrollView, View, Text, Platform } from "react-native";
import { Formik } from "formik";
import * as Yup from "yup";
import { router, useLocalSearchParams } from "expo-router";
import api from "@/services/axios";
import PopUpPadrao from "@/components/popUp";

// Validação do código enviado por e-mail
// O código deve ser um string e deve ser obrigatório
const validationSchema = Yup.object().shape({
    token: Yup.string()
        .required('O código é obrigatório')
})

// Tela de inserção do código, é a segunda no fluxo do inserir minha senha
// Aqui é onde queremos validar o código enviado por e-mail para confirmar se a pessoa pode ou não trocar a senha
// O código deve ser enviado por e-mail, e a pessoa deve inseri-lo aqui para prosseguir
export default function InserirToken() {
    const [carregandoEnvio, setCarregandoEnvio] = useState(false); // Estado de carregamento para o concluir
    const [isReenviando, setIsReenviando] = useState(false); // Estado para quando o usuário apertar o reenviar código
    const [isPostBom, setIsPostBom] = useState(false); // Estado para quando o post for bom

    // Controladores do modal para o reenvio
    const [isModalVisibleReenvio, setIsModalVisibleReenvio] = useState(false); // Estado para controlar a visibilidade do modal

    const toggleModalReenvio = () => {
        setIsModalVisibleReenvio(!isModalVisibleReenvio); // Alterna a visibilidade do modal
    };

    // Controladores do mesmo modal para o sucesso na validação
    const [isModalVisibleValidado, setIsModalVisibleValidado] = useState(false); // Estado para controlar a visibilidade do modal

    const toggleModalValidacao = () => {
        setIsModalVisibleValidado(!isModalVisibleValidado); // Alterna a visibilidade do modal
    }

    // Pegando o e-mail como parâmetro da rota 
    const { email } = useLocalSearchParams();

    // Aqui a pessoa clica em reenviar o código e o recebe novamente
    async function reenviarCodigo() {
        setIsReenviando(true);

        if (!email) {
            console.error("E-mail não encontrado. Redirecionando...");
            router.push("/"); // Redireciona caso não encontre o email
            return;
        }

        try {
            const _response = await api.patch('auth/recuperar-senha', { email })
            setIsPostBom(true)
            setIsModalVisibleReenvio(true) // Mostra o modal de sucesso
        } catch (error) {
            setIsPostBom(false)
            setIsModalVisibleReenvio(true)
            console.error('Erro ao reenviar o código:', error);
        } finally {
            setIsReenviando(false);
        }
    }

    // Aqui a pessoa insere o código e validaremos se ele coincide com o do banco de dados
    async function postValidarToken(values: { token: string }, setErrors: (erros: any) => void) {
        setCarregandoEnvio(true)

        if (!email) {
            setErrors({ token: 'Email não encontrado!'})
            console.error("E-mail não encontrado. Redirecionando...");
            router.push("/"); // Redireciona caso não encontre o email
            return;
        }

        try { 
            const response = await api.post('auth/recuperar-senha/validar-token', { token: values.token, email: email })
            console.log('Código de recuperação enviado com sucesso!', response.data);


            setIsPostBom(true)
            setIsModalVisibleValidado(true) // Mostra o modal de sucesso
            
        } catch (error) {
            setErrors({ token: 'Código inválido!'})
            console.error('Erro ao enviar token:', error);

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
                        initialValues={{ token: '' }}
                        onSubmit={async (values, { setErrors }) => {
                            await postValidarToken(values, setErrors)
                        }} // Chamando a função de validação do token
                        // onSubmit com os valores + o setErrors para manipularmos na função
                        validationSchema={validationSchema}
                    >
                        {({ handleChange, handleBlur, errors, setErrors, handleSubmit, values }) => (
                            <View className="w-full">

                                <Input
                                    label="Código"
                                    placeholder="Insira o código"
                                    onChangeText={handleChange('token')}
                                    onBlur={handleBlur('token')}
                                    onSubmitEditing={() => handleSubmit()}
                                    value={values.token} 
                                    autoCapitalize="none"                 
                                />
                                
                                {errors && (
                                    <Text className="text-red-500 flex flex-wrap">{errors.token}</Text>
                                )}

                                <View className="mt-12"/>
                                
                                <Botao
                                    estaSubmetendo={isReenviando}
                                    texto={isReenviando ? "Reenviando..." : "Reenviar código"}
                                    variant="secondary"
                                    onPress={() => reenviarCodigo()}
                                />
                                <View className="mt-4"/>
                                <Botao
                                    estaSubmetendo={carregandoEnvio}
                                    texto={carregandoEnvio ? "Validando..." : "Continuar"}
                                    variant="primary"
                                    onPress={() => handleSubmit()}
                                />

                                <PopUpPadrao
                                    isVisible={isModalVisibleValidado} // Passando a visibilidade do modal
                                    toggleModal={toggleModalValidacao} // Passando a função para alternar a visibilidade do modal
                                    onPress={isPostBom ?
                                        () => router.push({
                                            pathname: '/esqueci-senha/tres-senha',
                                            params: {
                                                token: values.token
                                            }
                                        })
                                        : () => {}
                                    }
                                    textoPopUp={isPostBom ? 'Código validado com sucesso!' : 'Erro ao validar código'}
                                    textoBotao={isPostBom ? 'Ok' : 'Tente novamente!'}
                                />
                                
                            </View>
                        )}
                    </Formik>

                    <PopUpPadrao
                        isVisible={isModalVisibleReenvio} // Passando a visibilidade do modal
                        toggleModal={toggleModalReenvio} // Passando a função para alternar a visibilidade do modal
                        onPress={() => {}}
                        textoPopUp={isPostBom ? 'Código reenviado com sucesso!' : 'Erro ao enviar código'}
                        textoBotao={isPostBom ? 'Ok' : 'Tente novamente!'}
                    />

                </View>

            </ScrollView>
        </KeyboardAvoidingView>
    )
}