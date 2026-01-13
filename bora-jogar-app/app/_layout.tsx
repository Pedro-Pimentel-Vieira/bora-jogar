import { Stack } from "expo-router";
import '../global.css';
import React from "react";
import { StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AuthContextProvider from "@/context/authContext";

// Rota com GestureHandlerRootView para evitar o erro de "NativeBase: GestureHandlerRootView is not found"
// Stack com headerShown: false para não mostrar o header padrão do expo-router 
// Stack com contentStyle para definir a cor de fundo da tela
// Stack com navigationBarColor para definir a cor da barra de navegação
// Stack com headerTintColor para definir a cor do texto do header
// Stack com statusBarStyle para definir a cor da barra de status
// Stack com statusBarBackgroundColor para definir a cor de fundo da barra de status
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}> {/* Added flex: 1 */}
      <AuthContextProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#333333" },
            navigationBarColor: "#333333",
          }}
        >
          <Stack.Screen 
            name="(tabs)" 
            options={{ 
              headerShown: false,
              contentStyle: { backgroundColor: "#333333" } 
            }} 
          />
        </Stack>
        <StatusBar
          backgroundColor={"#333333"}
          barStyle="light-content"
        />
      </AuthContextProvider>
    </GestureHandlerRootView>
  )
}