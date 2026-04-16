import React from "react";
import { View, Text } from "react-native";

interface QuadradoEstatisticoProps {
  readonly tipoEstatistica: string;
  readonly numero: string;
}

export default function QuadradoEstatistico({
  tipoEstatistica,
  numero,
}: QuadradoEstatisticoProps) {
  return (
    <View className="bg-brand-primary rounded-xl justify-between px-3 py-3 items-center"
      style={{ width: 92, minHeight: 96 }}
    >
      <Text className="text-color-body font-urbanist text-[12px] text-center leading-4">
        {tipoEstatistica}
      </Text>

      <Text className="text-color-body font-urbanist font-bold text-2xl text-center">
        {numero}
      </Text>
    </View>
  );
}