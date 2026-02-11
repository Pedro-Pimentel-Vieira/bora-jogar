import { Stack } from "expo-router";
import '../global.css';
import React from "react";
import { StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AuthContextProvider from "@/context/authContext";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthContextProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#333333" },
            navigationBarColor: "#333333",
          }}
        >
        </Stack>
        <StatusBar
          backgroundColor={"#333333"}
          barStyle="light-content"
        />
      </AuthContextProvider>
    </GestureHandlerRootView>
  )
}