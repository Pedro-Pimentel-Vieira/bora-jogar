import React from "react";
import { Platform, Text, TouchableOpacity, View } from "react-native";
import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useTheme } from "@/context/themeContext";

interface HeaderProps {
  titulo?: string;
  mostrarVoltar?: boolean; // passar "mostrarVoltar" ao usar o componente na tela quando tiver o botão de voltar no header
  onPressVoltar?: () => void;
  textoDireita?: string;
  onPressDireita?: () => void;
  botaoDireita?: React.ReactNode; //passar "botaoDireita" ao usar o componente quando tiver um botão a direita do header
}

export default function Header({
  titulo = "",
  mostrarVoltar = false,
  onPressVoltar,
  textoDireita,
  onPressDireita,
  botaoDireita,
}: HeaderProps) {
  const { brandColor } = useTheme();

  function handleVoltar() {
    if (onPressVoltar) {
      onPressVoltar();
      return;
    }

    if (router.canGoBack()) {
      router.back();
    }
  }

  return (
    <View
      className={`flex-row items-center px-4 pb-4 ${
        Platform.OS === "ios" ? "pt-8" : "pt-6"
      }`}
    >
      <View className="flex-row items-center flex-1">
        {mostrarVoltar && (
          <TouchableOpacity onPress={handleVoltar} className="pl-2 pr-2 ">
            <ArrowLeft color= "white" size={24} />
          </TouchableOpacity>
        )}

        <Text className="text-color-body font-urbanist font-bold text-[23px] pl-2">
          {titulo}
        </Text>
      </View>

      {botaoDireita ? (
        <View className="ml-3 pr-2">{botaoDireita}</View>
      ) : textoDireita ? (
        <TouchableOpacity onPress={onPressDireita} className="ml-3">
          <Text style={{ color: brandColor }} className="font-urbanist font-medium text-[15px] underline">
            {textoDireita}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
