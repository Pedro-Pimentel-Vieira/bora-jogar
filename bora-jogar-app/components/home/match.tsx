import React, { useMemo, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ImageBackground,
  Animated,
  PanResponder,
  Dimensions,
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

const { width } = Dimensions.get("window");
const SWIPE_THRESHOLD = width * 0.25;

export default function Matches({
  times,
  indexAtual,
  onLike,
  onDislike,
}: MatchesProps) {
  const timeAtual = times[indexAtual];
  const pan = useRef(new Animated.ValueXY()).current;

  const rotate = pan.x.interpolate({
    inputRange: [-width / 2, 0, width / 2],
    outputRange: ["-12deg", "0deg", "12deg"],
    extrapolate: "clamp",
  });

  const likeOpacity = pan.x.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  const dislikeOpacity = pan.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const resetPosition = () => {
    Animated.spring(pan, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: false,
    }).start();
  };

  const swipeRight = () => {
    Animated.timing(pan, {
      toValue: { x: width + 120, y: 0 },
      duration: 220,
      useNativeDriver: false,
    }).start(() => {
      pan.setValue({ x: 0, y: 0 });
      onLike();
    });
  };

  const swipeLeft = () => {
    Animated.timing(pan, {
      toValue: { x: -width - 120, y: 0 },
      duration: 220,
      useNativeDriver: false,
    }).start(() => {
      pan.setValue({ x: 0, y: 0 });
      onDislike();
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => {
          return Math.abs(gesture.dx) > 10 || Math.abs(gesture.dy) > 10;
        },
        onPanResponderMove: (_, gesture) => {
          pan.setValue({ x: gesture.dx, y: gesture.dy * 0.15 });
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx > SWIPE_THRESHOLD) {
            swipeRight();
          } else if (gesture.dx < -SWIPE_THRESHOLD) {
            swipeLeft();
          } else {
            resetPosition();
          }
        },
      }),
    [pan]
  );

  if (!timeAtual) {
    return (
      <View className="px-4">
        <View className="w-full flex-row justify-between items-center">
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
      <View className="w-full flex-row justify-between items-center px-4">
        <Text className="text-color-body font-urbanist font-bold text-xl">
          Encontrar adversários
        </Text>
        <TouchableOpacity onPress={() => {}}>
          <Filtro />
        </TouchableOpacity>
      </View>

      <View className="mt-4 px-4">
        <Animated.View
          {...panResponder.panHandlers}
          style={{
            transform: [
              { translateX: pan.x },
              { translateY: pan.y },
              { rotate },
            ],
          }}
          className="relative"
        >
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
              <Animated.View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  top: 16,
                  left: 16,
                  opacity: likeOpacity,
                  transform: [{ rotate: "-15deg" }],
                }}
              >
                <Text className="text-green-400 text-2xl font-bold">
                  CURTIDO
                </Text>
              </Animated.View>

              <Animated.View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  top: 16,
                  right: 16,
                  opacity: dislikeOpacity,
                  transform: [{ rotate: "15deg" }],
                }}
              >
                <Text className="text-red-400 text-2xl font-bold">
                  RECUSADO
                </Text>
              </Animated.View>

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
                <View className="flex-col">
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
        </Animated.View>
      </View>

      <View
        className="flex-row items-center justify-center mt-6"
        style={{ gap: 35 }}
      >
        <TouchableOpacity onPress={swipeLeft}>
          <Dislike />
        </TouchableOpacity>

        <TouchableOpacity onPress={swipeRight}>
          <Like />
        </TouchableOpacity>
      </View>
    </View>
  );
}