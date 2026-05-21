import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { jwtDecode } from "jwt-decode";
import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import '../global.css';
import React, { useEffect, useState } from "react";
import { StatusBar, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { vars } from "nativewind";
import AuthContextProvider, { useAuth } from "@/context/authContext";
import api from "@/services/axios";
import { TeamProvider } from "@/context/teamContext";
import { ThemeProvider } from "@/context/themeContext";

const queryClient = new QueryClient();

// Configura como as notificações serão exibidas no app
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function NotificationRegistrar() {
  const { token } = useAuth();
  const [registeredUserId, setRegisteredUserId] = useState<string | null>(null);

  useEffect(() => {
    async function registerForPushNotificationsAsync() {
      // 1. Verificar se usuário está logado
      if (!token) {
        console.log("Usuário não logado (sem token)");
        return;
      }

      // 2. Extrair ID do usuário do token
      let userId: string | null = null;
      try {
        const decoded: any = jwtDecode(token);
        userId = decoded?.ID_usuario
          ? String(decoded.ID_usuario)
          : decoded?.id
            ? String(decoded.id)
            : null;
      } catch (e) {
        console.error("Erro ao decodificar token:", e);
        return;
      }

      if (!userId) {
        console.log("ID do usuário não encontrado no token");
        return;
      }

      // Evitar registros duplicados para o mesmo usuário na mesma sessão
      if (registeredUserId === userId) {
        return;
      }

      if (!Device.isDevice) {
        console.warn("Precisa de um dispositivo físico para notificações push!");
        return;
      }

      console.log("Iniciando registro de token para usuário:", userId);

      try {
        // 3. Permissões
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== "granted") {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }

        if (finalStatus !== "granted") {
          console.warn("Permissão para notificações não concedida!");
          return;
        }

        // 4. Obter Token FCM
        const tokenData = await Notifications.getDevicePushTokenAsync();
        const pushToken = tokenData.data;
        console.log("Token FCM obtido:", pushToken);

        // 5. Enviar para Backend
        const response = await api.post("notificacao/push/register", {
          token: pushToken,
          idUsuario: userId,
        });

        console.log("Token registrado no backend:", response.status);
        setRegisteredUserId(userId);

        // 6. Canal Android
        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: "#FF231F7C",
          });
        }

      } catch (error) {
        console.error("Erro ao registrar token:", error);
      }
    }

    registerForPushNotificationsAsync();
  }, [token]);

  // Resetar quando deslogar
  useEffect(() => {
    if (!token) {
      setRegisteredUserId(null);
    }
  }, [token]);

  return null;
}

function AppWithTheme() {
  return (
    <View
      style={[
        { flex: 1 },
        vars({ "--color-brand-primary": "#25C552" }),
      ]}
    >
      <QueryClientProvider client={queryClient}>
        <TeamProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: "none",
              contentStyle: { backgroundColor: "#333333" },
              navigationBarColor: "#333333",
            }}
          >
          </Stack>
          <StatusBar
            backgroundColor={"#333333"}
            barStyle="light-content"
          />
        </TeamProvider>
      </QueryClientProvider>
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthContextProvider>
        <ThemeProvider>
          <AppWithTheme />
        </ThemeProvider>
        <NotificationRegistrar />
      </AuthContextProvider>
    </GestureHandlerRootView>
  );
}
