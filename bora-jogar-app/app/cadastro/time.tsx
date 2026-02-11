import Botao from "@/components/botao";
import Input from "@/components/input";
import Voltar from "@/components/voltar";
import { Formik } from "formik";
import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, View, Text, TextInput, TouchableOpacity, Platform, Animated } from "react-native";
import * as Yup from "yup";
import { Picker } from "@react-native-picker/picker";
import { Entypo, Feather } from "@expo/vector-icons";

// Validação do e-mail
// O e-mail deve ser um string e deve ser obrigatório e deve ser um e-mail válido
const validationSchema = Yup.object().shape({
    time: Yup.string()
        .required('O nome do time é obrigatório'),
    patrono: Yup.string()
        .required('O nome do patrono é obrigatório'),
    cor1: Yup.string()
        .required('A cor da camisa 1 é obrigatória'),
    cor2: Yup.string()
        .required('A cor da camisa 2 é obrigatória'),
    cep: Yup.string()
        .required('Endereço é obrigatório'),
    rua: Yup.string()
        .required('A rua é obrigatória'),
    numero: Yup.string()
        .required('O número do endereço é obrigatório'),
    complemento: Yup.string(),
    email: Yup.string()
        .required('O e-mail é obrigatório')
        .email('Insira um e-mail válido'),
    senha: Yup.string()
        .required('A senha é obrigatória'),
    confirmarSenha: Yup.string() // igualdade com a senha
        .required("Campo obrigatorio")
        .oneOf([Yup.ref("senha")], "As senhas devem ser iguais"),
});

export default function CadastroTime() {
    const scrollY = useRef(new Animated.Value(0)).current; // Para animar a mudança da altura do header
    const [isCarregando, setIsCarregando] = useState(false) // Inicializador de carregamento
    const [termosAceitos, setTermosAceitos] = useState(false);

    // Abrir e fechar modal
    const [isModalTermosVisible, setIsModalTermosVisible] = useState(false); // Estado para controlar a visibilidade do modal

    const toggleModalTermos = () => {
        setIsModalTermosVisible(!isModalTermosVisible); // Alterna a visibilidade do modal
    };

    // Setando os valores do endereço
    const [estado, setEstado] = useState('');
    const [cidade, setCidade] = useState('');
    const [bairro, setBairro] = useState('');
    const [rua, setRua] = useState('');
    const [showLocationFields, setShowLocationFields] = useState(false);

    const fetchCEPData = async (cep: string) => {
        try {    
            if (cep.length === 8) {
                const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                const data = await response.json();
                
                if (!data.erro) {
                    setCidade(data.localidade);
                    setEstado(data.uf);
                    setBairro(data.bairro);
                    setRua(data.logradouro);
                    setShowLocationFields(true);
                } else {
                    // CEP não encontrado
                    setShowLocationFields(false);
                }
            } else {
                setShowLocationFields(false);
            }
        } catch (error) {
            console.error('Erro ao buscar CEP:', error);
        }
    };

    // Referenciador
    const senhaRef = useRef<TextInput>(null);

    const [opcoesModalidade, setOpcoesModalidade] = useState([
        "Futebol de campo",
        "Futsal",
        "Futebol 7",
        "Futebol de salão",
        "Futebol de grama",
        "Futebol de terra",
        "Futebol de areia",
    ]);

    const [selectedModalidade, setSelectedModalidade] = useState("Futebol de Campo");

    const [opcoesCategoria, setOpcoesCategoria] = useState([
        "Sub-13", 
        "Sub-15",
        "Sub-17",
        "Adulto",
        "Infantil",
        "Feminino",
        "Veterano",
        "Juvenil",
    ]);

    const [selectedCategoria, setSelectedCategoria] = useState("Sub-13");

    const [opcoesSede, setOpcoesSede] = useState([
        "Campo do time",
        "Casa do patrono",
        "Casa de algum jogador"
    ]);

    const [selectedSede, setSelectedSede] = useState("Campo do time");

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={{ flex: 1, backgroundColor: '#333333' }}
        >
            <ScrollView
                style={{ flex: 1 }}   
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: false }
                )}
                scrollEventThrottle={16} // Atualiza a cada 16ms
                contentContainerStyle={{ flexGrow: 1 }}
                keyboardShouldPersistTaps="handled" // Permite que o teclado permaneça aberto ao tocar fora do campo
                showsVerticalScrollIndicator={true}
                showsHorizontalScrollIndicator={false}
            >
    
                <View className='w-screen justify-start flex flex-col' style={{ paddingHorizontal: 30}}>
                    <Voltar/>

                    <Formik
                        initialValues={{ time: '', patrono: '', cor1: '', cor2: '', cep: '', email: '', senha: '', confirmarSenha: '', numero: '', complemento: '' }}
                        onSubmit={async (values, {setErrors}) => {
                            
                        }}
                        validationSchema={validationSchema}
                    >
                        {({ handleChange, handleBlur, handleSubmit, values, errors }) => (
                            <View className="w-full mt-8 flex flex-col">

                                <Input
                                    label="Time"
                                    semMargem={true}
                                    placeholder="Cadastre o nome do seu time"
                                    onChangeText={handleChange('time')}
                                    onBlur={handleBlur('time')}
                                    value={values.time}   
                                    enterKeyHint="next"
                                    returnKeyType="next"
                                    onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                />

                                {errors.time && (
                                    <Text className="text-red-500">{errors.time}</Text>
                                )}

                                <View className='mt-4'/>

                                <Input
                                    label="Patrono"
                                    semMargem={true}
                                    placeholder="Cadastre o nome do seu patrono"
                                    onChangeText={handleChange('patrono')}
                                    onBlur={handleBlur('patrono')}
                                    value={values.patrono} 
                                    enterKeyHint="next"
                                    returnKeyType="next"
                                    onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                />

                                {errors.patrono && (
                                    <Text className="text-red-500">{errors.patrono}</Text>
                                )}

                                <View className='mt-4'/>

                                <Input
                                    label="Cor predominante 1"
                                    semMargem={true}
                                    placeholder="Insira a cor 1 do uniforme"
                                    onChangeText={handleChange('cor1')}
                                    onBlur={handleBlur('cor1')}
                                    value={values.cor1}  
                                    enterKeyHint="next"
                                    returnKeyType="next"
                                    onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                />

                                {errors.cor1 && (
                                    <Text className="text-red-500">{errors.cor1}</Text>
                                )}

                                <View className='mt-4'/>

                                <Input
                                    label="Cor predominante 2"
                                    semMargem={true}
                                    placeholder="Insira a cor 2 do uniforme"
                                    onChangeText={handleChange('cor2')}
                                    onBlur={handleBlur('cor2')}
                                    value={values.cor2}  
                                    enterKeyHint="next"
                                    returnKeyType="next"
                                    onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                />

                                {errors.cor2 && (
                                    <Text className="text-red-500">{errors.cor2}</Text>
                                )}

                                <View className='mt-4'/>

                                <Text className="text-sm font-extralight text-color-body mb-1 font-urbanist">Tipo de Sede/Campo</Text>
                                <View className={`flex flex-row items-center justify-center border-2 border-gray-1 rounded-lg`}
                                    style={{ height: 45 }}
                                >
                                    <Picker
                                        selectedValue={selectedSede}
                                        onValueChange={(sede, itemIndex) => setSelectedSede(sede)}
                                        style={{
                                            color: 'white', 
                                            width: '100%', 
                                            fontSize: 16, 
                                            fontFamily: 'Urbanist_400Regular'
                                        }} 
                                        dropdownIconColor="white" 
                                        mode="dropdown" 
                                    >
                                        {opcoesSede.map((option) => (
                                            <Picker.Item 
                                                label={option} 
                                                value={option} 
                                                key={option} 
                                                style={{color: 'white', fontSize: 16, fontFamily: 'Urbanist_400Regular'}}
                                                color="#4F4F4F"
                                            />
                                        ))}
                                    </Picker>
                                </View>

                                <View className='mt-4'/>

                                <Input
                                    label="CEP"
                                    semMargem={true}
                                    placeholder="Insira seu CEP"
                                    onChangeText={(text) => {
                                        handleChange('cep')(text);
                                        fetchCEPData(text);
                                    }}
                                    onBlur={handleBlur('cep')}
                                    value={values.cep}  
                                    autoCapitalize="none"  
                                    enterKeyHint="next"
                                    returnKeyType="next"
                                    keyboardType="numeric"
                                    onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                />

                                {showLocationFields && (
                                    <>
                                        <View className='mt-4'/>
                                        <Input
                                            label="Estado"
                                            semMargem={true}
                                            placeholder=""
                                            value={estado}
                                            editable={false} // Make it read-only since it comes from API
                                        />

                                        <View className='mt-4'/>
                                        <Input
                                            label="Cidade"
                                            semMargem={true}
                                            placeholder=""
                                            value={cidade}
                                            editable={false} // Make it read-only since it comes from API
                                        />

                                        <View className='mt-4'/>
                                        <Input
                                            label="Bairro"
                                            semMargem={true}
                                            placeholder=""
                                            value={bairro}
                                            editable={false} // Make it read-only since it comes from API
                                        />

                                        <View className='mt-4'/>
                                        <Input
                                            label="Rua"
                                            semMargem={true}
                                            placeholder=""
                                            value={rua}
                                            editable={false} // Make it read-only since it comes from API
                                        />

                                        <View className='mt-4'/>
                                        <Input
                                            label="Número"
                                            semMargem={true}
                                            placeholder=""
                                            onChangeText={handleChange('numero')}
                                            onBlur={handleBlur('numero')}
                                            value={values.numero}  
                                            autoCapitalize="none"  
                                            enterKeyHint="next"
                                            returnKeyType="next"
                                            keyboardType="numeric"
                                            onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                        />

                                        {errors.numero && (
                                            <Text className="text-red-500">{errors.numero}</Text>
                                        )}

                                        <View className='mt-4'/>
                                        <Input
                                            label="Complemento"
                                            semMargem={true}
                                            placeholder=""
                                            onChangeText={handleChange('complemento')}
                                            onBlur={handleBlur('complemento')}
                                            value={values.complemento}  
                                            enterKeyHint="next"
                                            returnKeyType="next"
                                            onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                        />
                                    </>
                                )}

                                <View className='mt-4'/>
                                
                                <Text className="text-sm font-extralight text-color-body mb-1 font-urbanist">Modalidade</Text>
                                <View className={`flex flex-row items-center justify-center border-2 border-gray-1 rounded-lg`}
                                    style={{ height: 45 }}
                                >
                                    <Picker
                                        selectedValue={selectedModalidade}
                                        onValueChange={(itemValue, itemIndex) => setSelectedModalidade(itemValue)}
                                        style={{color: 'white', width: '100%', fontSize: 16, fontFamily: 'Urbanist_400Regular'}} 
                                        dropdownIconColor="white" 
                                        mode="dropdown" 
                                    >
                                        {opcoesModalidade.map((option) => (
                                            <Picker.Item 
                                                label={option} 
                                                value={option} 
                                                key={option} 
                                                color="#4F4F4F"
                                            />
                                        ))}
                                    </Picker>
                                </View>

                                <View className='mt-4'/>
                                
                                <Text className="text-sm font-extralight text-color-body mb-1 font-urbanist">Categoria</Text>
                                <View className={`flex flex-row items-center justify-center border-2 border-gray-1 rounded-lg`}
                                    style={{ height: 45 }}
                                >
                                    <Picker
                                        selectedValue={selectedCategoria}
                                        onValueChange={(itemValue, itemIndex) => setSelectedCategoria(itemValue)}
                                        style={{color: 'white', width: '100%', fontSize: 16, fontFamily: 'Urbanist_400Regular'}} 
                                        dropdownIconColor="white" 
                                        mode="dropdown" 
                                    >
                                        {opcoesCategoria.map((option) => (
                                            <Picker.Item 
                                                label={option} 
                                                value={option} 
                                                key={option} 
                                                color="#4F4F4F"
                                            />
                                        ))}
                                    </Picker>
                                </View>

                                <View className='mt-4'/>

                                <Input
                                    label="E-mail"
                                    semMargem={true}
                                    placeholder="Cadastre seu e-mail"
                                    onChangeText={handleChange('email')}
                                    onBlur={handleBlur('email')}
                                    value={values.email}  
                                    autoCapitalize="none"  
                                    enterKeyHint="next"
                                    returnKeyType="next"
                                    onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                />

                                {errors.email && (
                                    <Text className="text-red-500">{errors.email}</Text>
                                )}

                                <View className='mt-4'/>

                                <Input
                                    label="Senha"
                                    semMargem={true}
                                    placeholder="Cadastre sua senha"
                                    onChangeText={handleChange('senha')}
                                    onBlur={handleBlur('senha')}
                                    onSubmitEditing={() => senhaRef.current?.focus()} // vai para o próximo input
                                    value={values.senha}   
                                    secure      
                                    autoCapitalize="none"
                                    enterKeyHint="next"
                                    returnKeyType="next"                                    ref={senhaRef} // aplica a ref aqui
                                /> 

                                {errors.senha && (
                                    <Text className="text-red-500 flex flex-wrap" style={{marginBottom: 10}}>{errors.senha}</Text>
                                )}

                                <View className='mt-4'/>

                                <Input
                                    label="Confirmar senha"
                                    semMargem={true}
                                    placeholder="Cadastre sua senha novamente"
                                    onChangeText={handleChange('confirmarSenha')}
                                    onBlur={handleBlur('confirmarSenha')}
                                    onSubmitEditing={() => handleSubmit()}
                                    value={values.confirmarSenha}   
                                    secure      
                                    autoCapitalize="none"
                                    enterKeyHint="done"
                                    returnKeyType="done"
                                    ref={senhaRef} // aplica a ref aqui
                                /> 

                                {errors.confirmarSenha && (
                                    <Text className="text-red-500 flex flex-wrap" style={{marginBottom: 10}}>{errors.confirmarSenha}</Text>
                                )}

                                <TouchableOpacity 
                                    className="mt-10 flex flex-row justify-center items-center w-full gap-2"
                                    onPress={() => {}} // faz nada ainda
                                >
                                    <Entypo name="upload" size={20} color="#25C552"/>
                                    <Text className="font-urbanist text-brand-primary text-base font-medium">Upload Logo do Time</Text>
                                </TouchableOpacity>

                                <View style={{ marginTop: 32 }}/>

                                <Botao
                                    estaSubmetendo={isCarregando}
                                    texto={isCarregando ? "Cadastrando..." : "Cadastre-se"}
                                    variant="primary"
                                    onPress={() => handleSubmit()}
                                />


                                <View 
                                    className="mt-10 flex flex-row justify-center items-center w-full gap-2 mb-10"
                                >
                                    <TouchableOpacity 
                                        onPress={() => setTermosAceitos(!termosAceitos)}
                                    >
                                        {termosAceitos ? (
                                            <Feather name="check-square" size={24} color="white" />
                                        ) : (
                                            <Feather name="square" size={24} color="white" />
                                        )}
                                    </TouchableOpacity>

                                    <View className='flex flex-row flex-wrap w-2/3'>
                                        <Text className="font-urbanist text-white text-base font-medium">Li e aceito os </Text>
                                        <Text className="font-urbanist text-brand-primary text-base font-medium underline">Termos de uso</Text>
                                        <Text className="font-urbanist text-white text-base font-medium"> e </Text>
                                        <Text className="font-urbanist text-brand-primary text-base font-medium underline">Política de privacidade*</Text>
                                    </View>
                                </View>
                                
                            </View>
                        )}
                    </Formik>
                    
                </View>
            </ScrollView>    
        </KeyboardAvoidingView>
    )
}