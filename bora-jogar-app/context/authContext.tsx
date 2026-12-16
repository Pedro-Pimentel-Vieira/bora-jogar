import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useEffect,
    ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface AuthContextData {
    signIn: (responseData: {access_token: string, user: User}) => Promise<void>;
    signOut: () => Promise<void>;
    saveUserInfo: (user: User) => Promise<void>;
    token: string;
    user: User;
    loading: boolean;
}

interface User {
    ID_usuario: number; 
    email: string;
    papeis: string[];
}

const AuthContext = createContext<AuthContextData | undefined>(undefined);

export default function AuthContextProvider({ children }: {readonly children: ReactNode}) {
    const [token, setToken] = useState("");
    const [user, setUser] = useState<User>({
        ID_usuario: 0,
        email: "",
        papeis: [],
    });
    const [loading, setLoading] = useState(true);

    const loadStoragedData = useCallback(async () => {
        try {
            const [token, user] = await AsyncStorage.multiGet([
                "@BoraJogar:token",
                "@BoraJogar:user",
            ]);
            if (token[1]) {
                console.log("Token recuperado:", token[1]);
                setToken(token[1]);
            } else {
                console.error("Token não encontrado");
            }
            if (user[1]) {
                console.log("Usuário recuperado:", user[1]);
                setUser(JSON.parse(user[1]) as User);
            } else {
                console.error("Usuário não encontrado");
            }
        } catch (error) {
            console.error("Erro ao recuperar dados do AsyncStorage:", error);
        }
        finally {
            setLoading(false);
        }
    }, []); 

    const signIn = useCallback(async (responseData: {access_token: string, user: User}) => {
        try {
            if (!responseData.access_token || !responseData.user) {
                throw new Error("Dados de autenticação inválidos");
            }
        
            console.log("Armazenando token e informações do usuário...");
            await AsyncStorage.multiSet([
                ["@BoraJogar:token", responseData.access_token],
                ["@BoraJogar:user", JSON.stringify(responseData.user)]
            ]);
            
            setToken(responseData.access_token);
            setUser(responseData.user);
            console.log("Autenticação realizada com sucesso");
        } catch (error) {
            console.error("Erro ao salvar os dados de autenticação:", error);
        }
    }, []);
    
    const signOut = useCallback(async () => {
        try {
            console.log("Removendo dados do AsyncStorage...");
            await AsyncStorage.clear();
            setToken("");
            setUser({ ID_usuario: 0, email: "" , papeis: []});

            console.log("Logout realizado com sucesso.");
        } catch (error) {
            console.error("Erro ao realizar logout:", error);
        }
    }, []);

    const saveUserInfo = useCallback(async (user: User) => {
        try {
            console.log("Armazenando informações do usuário...");
        
            // Salvando no AsyncStorage
            await AsyncStorage.setItem("@BoraJogar:user", JSON.stringify(user));
            console.log("Usuário armazenado no AsyncStorage:", user);
        
            // Atualizando o estado
            setUser(user);
            console.log("Estado do usuário atualizado:", user);
        } catch (error) {
            console.error("Erro ao salvar informações do usuário:", error);
        }
    }, []);

    useEffect(() => {
        loadStoragedData();
    }, [loadStoragedData]);

    const contextValue = React.useMemo(() => ({
        signIn,
        signOut,
        saveUserInfo,
        token,
        user,
        loading,
    }), [signIn, signOut, saveUserInfo, token, user, loading]);

    return (
        <AuthContext.Provider value={contextValue}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}