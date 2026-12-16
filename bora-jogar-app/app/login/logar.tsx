import Botao from "@/components/botao";
import Input from "@/components/input";
import PopUpTermos from "@/components/cadastro/popUpTermos";
import Voltar from "@/components/voltar";
import { useAuth } from "@/context/authContext";
import api from "@/services/axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { Formik } from "formik";
import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, View, Text, TextInput, TouchableOpacity, Platform } from "react-native";
import * as Yup from "yup";

// Validação do e-mail
// O e-mail deve ser um string e deve ser obrigatório e deve ser um e-mail válido
const validationSchema = Yup.object().shape({
    email: Yup.string()
        .required('O e-mail é obrigatório')
        .email('Insira um e-mail válido'),
    senha: Yup.string()
        .required('A senha é obrigatória'),
});

export default function Login() {
    const [isCarregando, setIsCarregando] = useState(false) // Inicializador de carregamento
    const { signIn, saveUserInfo } = useAuth(); // context de autenticação

    // Abrir e fechar modal
    const [isModalVisible, setIsModalVisible] = useState(false); // Estado para controlar a visibilidade do modal

    const toggleModal = () => {
        setIsModalVisible(!isModalVisible); // Alterna a visibilidade do modal
    };
    
    // Referenciador
    const senhaRef = useRef<TextInput>(null);

    // Logar
    async function logar(values: { email: string; senha: string }, setErrors: (erros: any) => void) {
        setIsCarregando(true);
        try {
            // Requisição do login
            const response = await api.post("auth/login", values);
            console.log("Resposta do login:", response.data);
    
            type LoginResponse = { access_token: string; user: { ID_usuario: number; email: string; papeis: string[] } };
            const { access_token, user } = response.data as LoginResponse;
    
            if (!access_token || !user) {
                throw new Error("Erro inesperado no login. Token ou usuário inválidos.");
            }
    
            // Salvando as informações do usuário antes de redirecionar
            await saveUserInfo(user);
    
            console.log("Token enviado: ", access_token);
    
            // Chamando a função de signIn para salvar o token
            await signIn({ access_token, user });
            console.log("Login realizado com sucesso!!!");
    
            // Salvando as informações do usuário no AsyncStorage
            await AsyncStorage.setItem("@userEmail", user.email);
            await AsyncStorage.setItem("@userID", String(user.ID_usuario));
    
            console.log("Dados salvos no AsyncStorage.");
            router.push("/(tabs)/home/page");

        } catch (error: any) {
        
            console.log("Erro no login:", error.response?.data);
        
            if (error.response?.status === 401) {
                setErrors({ senha: "Senha inválida" });
            } else if (error.response?.status === 404) {
                setErrors({ email: "Email não cadastrado" });
            } else if (error.response?.status !== undefined ) {
                setErrors({ senha: "Erro ao realizar login. Tente novamente." });
            }
        } finally {
            setIsCarregando(false);
        }
    }    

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
    
                <View className='w-screen h-screen justify-start flex flex-col' style={{ paddingHorizontal: 30}}>
                    <Voltar/>

                    <Text className='color-brand-primary font-urbanist font-bold text-5xl text-center mt-10'>Bora jogar</Text>

                    <Formik
                        initialValues={{ email: '', senha: '' }}
                        onSubmit={async (values, {setErrors}) => {
                            await logar(values, setErrors)
                        }}
                        validationSchema={validationSchema}
                    >
                        {({ handleChange, handleBlur, handleSubmit, values, errors, touched, submitCount }) => (
                            <View className="w-full" style={{ marginTop: 131 }}>

                                <Input
                                    label="E-mail"
                                    placeholder="Insira seu e-mail cadastrado"
                                    onChangeText={handleChange('email')}
                                    onBlur={handleBlur('email')}
                                    value={values.email}  
                                    autoCapitalize="none"  
                                    enterKeyHint="next"
                                    returnKeyType="next"
                                    onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                />

                                {(touched.email || submitCount > 0) && errors.email && (
                                    <Text className="text-red-500" style={{marginBottom: 10}}>{errors.email}</Text>
                                )}

                                <Input
                                    label="Senha"
                                    placeholder="Insira sua senha cadastrada"
                                    onChangeText={handleChange('senha')}
                                    onBlur={handleBlur('senha')}
                                    onSubmitEditing={() => handleSubmit()}
                                    value={values.senha}   
                                    secure      
                                    autoCapitalize="none"
                                    enterKeyHint="done"
                                    returnKeyType="done"
                                    ref={senhaRef} // aplica a ref aqui
                                /> 

                                {(touched.senha || submitCount > 0) && errors.senha && (
                                    <Text className="text-red-500 flex flex-wrap">{errors.senha}</Text>
                                )}

                                <TouchableOpacity 
                                    className="items-end"
                                    onPress={() => router.push('/esqueci-senha/um-email')}
                                >
                                    <Text className="font-urbanist text-brand-primary text-sm font-medium">Esqueceu sua senha?</Text>
                                </TouchableOpacity>

                                <View style={{ marginTop: 32 }}/>

                                <Botao
                                    estaSubmetendo={isCarregando}
                                    texto={isCarregando ? "Logando..." : "Fazer login"}
                                    variant="primary"
                                    onPress={() => handleSubmit()}
                                />
                                
                            </View>
                        )}
                    </Formik>

                    <View className="flex flex-col justify-center items-center mt-auto mb-12">
                        <Text className="text-color-body font-urbanist font-normal text-xs">
                            Ao fazer login, você está aceitando nossos
                        </Text>

                        <TouchableOpacity 
                            onPress={() => toggleModal()} 
                        >
                            <Text className="text-color-body font-urbanist font-bold text-xs">
                                Termos e Condições
                            </Text>
                        </TouchableOpacity>

                        <PopUpTermos 
                            isVisible={isModalVisible} 
                            toggleModal={toggleModal} 
                            onPress={toggleModal}
                        />
                    </View>
                    
                </View>
            </ScrollView>    
        </KeyboardAvoidingView>
    )
}
