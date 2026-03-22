import { Stack } from "expo-router";
import "../global.css";
import React from "react";
import { StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AuthContextProvider from "@/context/authContext";
import { TeamProvider } from "@/context/teamContext";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthContextProvider>
        <TeamProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: "#333333" },
              navigationBarColor: "#333333",
            }}
          />
          <StatusBar
            backgroundColor="#333333"
            barStyle="light-content"
          />
        </TeamProvider>
      </AuthContextProvider>
    </GestureHandlerRootView>
  );
}