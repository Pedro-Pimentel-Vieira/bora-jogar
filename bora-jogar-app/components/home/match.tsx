import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ImageBackground,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Filtro from "../filtro";
import { Dislike, Like } from "./botoesCurtir";

interface Anexo {
  id: number;
  public_url?: string | null;
}

interface TimeItem {
  ID_time: number;
  NM_time: string;
  anexo?: Anexo | null;
  totalPartidas?: number;
}

interface MatchesProps {
  readonly times: TimeItem[];
  readonly indexAtual: number;
  readonly onLike: () => void;
  readonly onDislike: () => void;
}

export default function Matches({
  times,
  indexAtual,
  onLike,
  onDislike,
}: MatchesProps) {
  const timeAtual = times[indexAtual];

  if (!timeAtual) {
    return (
      <View className="px-4">
        <View className="w-full flex flex-row justify-between items-center">
          <Text className="text-color-body font-urbanist font-bold text-xl">
            Encontrar adversários
          </Text>
          <TouchableOpacity onPress={() => {}}>
            <Filtro />
          </TouchableOpacity>
        </View>

        <View className="mt-4">
          <Text className="text-color-body font-urbanist">
            Nenhum time encontrado.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View>
      <View className="w-full flex flex-row justify-between items-center px-4">
        <Text className="text-color-body font-urbanist font-bold text-xl">
          Encontrar adversários
        </Text>
        <TouchableOpacity onPress={() => {}}>
          <Filtro />
        </TouchableOpacity>
      </View>

      <View className="mt-4 px-4">
        <View
          className="relative w-full rounded-xl overflow-hidden"
          style={{ aspectRatio: 16 / 9, borderRadius: 16, overflow: "hidden" }}
        >
          <ImageBackground
            source={
              timeAtual.anexo?.public_url
                ? { uri: timeAtual.anexo.public_url }
                : require("./../../assets/images/icon.png")
            }
            className="w-full h-full"
            resizeMode="cover"
          >
            <LinearGradient
              colors={["transparent", "#090909"]}
              locations={[0.2, 1]}
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: "40%",
                padding: 16,
                justifyContent: "flex-end",
              }}
            >
              <View className="flex flex-col">
                <Text className="text-white text-base font-urbanist font-bold">
                  {timeAtual.NM_time}
                </Text>
                <Text className="text-sm font-urbanist font-normal text-white">
                  {timeAtual.totalPartidas ?? 0} partidas realizadas
                </Text>
              </View>
            </LinearGradient>
          </ImageBackground>
        </View>
      </View>

      <View
        className="flex flex-row items-center justify-center mt-6"
        style={{ gap: 35 }}
      >
        <TouchableOpacity onPress={onDislike}>
          <Dislike />
        </TouchableOpacity>
        <TouchableOpacity onPress={onLike}>
          <Like />
        </TouchableOpacity>
      </View>
    </View>
  );
}