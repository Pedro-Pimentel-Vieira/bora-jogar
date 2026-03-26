import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { ChevronLeft } from "lucide-react-native";
import { router } from "expo-router";

interface HeaderProps {
  titulo?: string;
  mostrarVoltar?: boolean;
  botaoDireita?: React.ReactNode;
  onVoltar?: () => void;
}

export default function Header({
  titulo = "",
  mostrarVoltar = false,
  botaoDireita,
  onVoltar,
}: HeaderProps) {
  function handleVoltar() {
    if (onVoltar) {
      onVoltar();
      return;
    }

    if (router.canGoBack()) {
      router.back();
    }
  }

  return (
    <View className="h-[64px] flex-row items-center justify-between px-4 bg-white">
      <View className="w-[40px] items-start">
        {mostrarVoltar ? (
          <TouchableOpacity onPress={handleVoltar} className="p-1">
            <ChevronLeft size={24} color="#000" />
          </TouchableOpacity>
        ) : null}
      </View>

      <Text className="flex-1 text-center text-[20px] font-bold text-black">
        {titulo}
      </Text>

      <View className="w-[40px] items-end">
        {botaoDireita ? botaoDireita : null}
      </View>
    </View>
  );
}