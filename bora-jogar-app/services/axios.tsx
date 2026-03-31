import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const api = axios.create({
    //baseURL: 'https://back-futeba.onrender.com',
    //baseURL: "http://localhost:3100",
    baseURL: "http://192.168.37.185:3100",
});

// Interceptor de requisição
api.interceptors.request.use(
    async (config: any) => {
        const token = await AsyncStorage.getItem("@Futeba:token"); // Usando await para esperar a resposta do AsyncStorage

        if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`; // Incluindo o token no cabeçalho da requisição
        }
        
        return config; // Retornando a configuração modificada
    },
    (error: any) => {
        return Promise.reject(new Error(error.message ?? "Erro no Axios")); // Tratamento de erro
    }
);

export default api;