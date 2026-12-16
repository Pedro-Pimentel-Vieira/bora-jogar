import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const DEFAULT_ERROR_MESSAGE = "Não foi possível concluir a solicitação. Tente novamente.";

function extractRawErrorMessage(error: any): string {
    const backendMessage = error?.response?.data?.message;

    if (typeof backendMessage === "string" && backendMessage.trim()) {
        return backendMessage.trim();
    }

    if (Array.isArray(backendMessage) && backendMessage.length > 0) {
        return backendMessage.filter((item) => typeof item === "string").join(" ").trim();
    }

    if (typeof error?.message === "string" && error.message.trim()) {
        return error.message.trim();
    }

    return "";
}

function looksTechnicalError(message: string): boolean {
    return /(prisma|sql|sqlite|postgres|mysql|mariadb|mongodb|query failed|constraint|foreign key|unique constraint|duplicate key|table|column|database|schema|relation|host|port|localhost|127\.0\.0\.1|onrender|stack|timeout|exception|trace|uuid|objectid|syntax error|invalid input syntax|violates)/i.test(
        message
    );
}

function getFriendlyErrorMessage(error: any): string {
    const status = error?.response?.status;
    const rawMessage = extractRawErrorMessage(error);

    if (status === 401) {
        return "Sua sessão expirou. Faça login novamente.";
    }

    if (status === 403) {
        return "Você não tem permissão para realizar esta ação.";
    }

    if (status === 404) {
        return "Não foi possível encontrar as informações solicitadas.";
    }

    if (status === 409) {
        if (/e-?mail/i.test(rawMessage)) {
            return "Já existe um cadastro com este e-mail.";
        }

        if (/telefone/i.test(rawMessage)) {
            return "Já existe um cadastro com este telefone.";
        }

        return "Os dados informados já estão em uso.";
    }

    if (status === 400 || status === 422) {
        if (rawMessage && !looksTechnicalError(rawMessage)) {
            return rawMessage;
        }

        return "Verifique os dados informados e tente novamente.";
    }

    if (status >= 500) {
        return "Ocorreu um erro interno. Tente novamente em instantes.";
    }

    if (rawMessage && !looksTechnicalError(rawMessage)) {
        return rawMessage;
    }

    return DEFAULT_ERROR_MESSAGE;
}

const api = axios.create({
    // Endereço do backend: defina EXPO_PUBLIC_API_URL no arquivo .env (ex.: http://SEU-IP:3100)
    baseURL: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3100"
});

// Interceptor de requisição
api.interceptors.request.use(
    async (config: any) => {
        const token = await AsyncStorage.getItem("@BoraJogar:token"); // Usando await para esperar a resposta do AsyncStorage

        if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`; // Incluindo o token no cabeçalho da requisição
        }
        
        return config; // Retornando a configuração modificada
    },
    (error: any) => {
        return Promise.reject(new Error(error.message ?? "Erro no Axios")); // Tratamento de erro
    }
);

api.interceptors.response.use(
    (response) => response,
    (error: any) => {
        const rawMessage = extractRawErrorMessage(error);
        const friendlyMessage = getFriendlyErrorMessage(error);

        error.originalMessage = rawMessage || undefined;
        error.userMessage = friendlyMessage;
        error.message = friendlyMessage;

        if (error?.response?.data) {
            if (typeof error.response.data === "object") {
                error.response.data = {
                    ...error.response.data,
                    originalMessage: rawMessage || error.response.data.originalMessage,
                    message: friendlyMessage,
                };
            } else {
                error.response.data = {
                    message: friendlyMessage,
                    originalMessage: rawMessage || undefined,
                };
            }
        }
        
        return Promise.reject(error);
    }
);

export default api;
