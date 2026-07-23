import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";

import Header from "@/components/header";
import { useTheme } from "@/context/themeContext";
import api from "@/services/axios";

interface Etiqueta {
  ID_etiqueta: number;
  etiqueta: string;
  padrao?: boolean;
  ID_usuario?: number | null;
}

export default function EtiquetasFinancasPage() {
  const { brandColor } = useTheme();
  const [carregando, setCarregando] = useState(true);
  const [etiquetas, setEtiquetas] = useState<Etiqueta[]>([]);
  const [novaEtiqueta, setNovaEtiqueta] = useState("");
  const [criandoEtiqueta, setCriandoEtiqueta] = useState(false);

  async function buscarEtiquetas() {
    try {
      setCarregando(true);
      const response = await api.get<Etiqueta[]>("/etiqueta");
      setEtiquetas(response.data ?? []);
    } catch (error) {
      console.log("Erro ao buscar etiquetas:", error);
      setEtiquetas([]);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void buscarEtiquetas();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      void buscarEtiquetas();
    }, [])
  );

  async function adicionarNovaEtiqueta() {
    const nomeNormalizado = novaEtiqueta.trim();

    if (etiquetas.length >= 65) {
      Alert.alert("Limite atingido", "Voce ja atingiu o limite de etiquetas disponiveis.");
      return;
    }

    if (
      !nomeNormalizado ||
      etiquetas.some(
        (item) => item.etiqueta.toLowerCase() === nomeNormalizado.toLowerCase()
      )
    ) {
      return;
    }

    try {
      setCriandoEtiqueta(true);
      const response = await api.post<Etiqueta>("/etiqueta", {
        etiqueta: nomeNormalizado,
      });

      setEtiquetas((atual) => [...atual, response.data]);
      setNovaEtiqueta("");
    } catch (error) {
      console.log("Erro ao criar etiqueta:", error);
      Alert.alert("Erro", "Nao foi possivel criar a etiqueta.");
    } finally {
      setCriandoEtiqueta(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-color-background" edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
      <View className="flex-1 bg-color-background">
        <Header
          titulo="Etiquetas"
          mostrarVoltar
          onPressVoltar={() => router.replace("/(tabs)/Financas/page")}
          botaoDireita={
            <TouchableOpacity activeOpacity={0.85}>
              <Text className="font-urbanist text-[18px] text-[#25C552]">Editar</Text>
            </TouchableOpacity>
          }
        />

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-4">
            <Text className="font-urbanist text-[18px] text-color-body">
              Todas as etiquetas
            </Text>
          </View>

          {carregando ? (
            <View className="items-center py-8">
              <ActivityIndicator size="small" color={brandColor} />
            </View>
          ) : (
            <View className="flex-row flex-wrap gap-2">
              {etiquetas.map((etiqueta) => (
                <View
                  key={etiqueta.ID_etiqueta}
                  className="rounded-full bg-[#2D7D41] px-3 py-2"
                >
                  <Text className="font-urbanist text-[13px] text-color-body">
                    {etiqueta.etiqueta}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View className="mt-12">
            <View className="flex-row items-center gap-3">
              <View className="flex-1">
                <View className="border-b border-[#EDEDED]">
                  <TextInput
                    value={novaEtiqueta}
                    onChangeText={setNovaEtiqueta}
                    placeholder="Nome da etiqueta"
                    placeholderTextColor="#A3A3A3"
                    maxLength={20}
                    underlineColorAndroid="transparent"
                    className="border-0 px-0 py-2 font-urbanist text-color-body outline-none"
                  />
                </View>
                <Text className="mt-1 text-right font-urbanist text-[12px] text-gray-3">
                  {`${novaEtiqueta.length}/20`}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={criandoEtiqueta}
                onPress={adicionarNovaEtiqueta}
                className="rounded-full border border-[#25C552] px-4 py-2"
              >
                {criandoEtiqueta ? (
                  <ActivityIndicator size="small" color="#25C552" />
                ) : (
                  <Text className="font-urbanist text-[16px] text-[#25C552]">
                    + Nova etiqueta
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
