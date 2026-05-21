import { MapPin } from "lucide-react-native";
import React, { useMemo, useState } from "react";
import { LayoutChangeEvent, Text, View } from "react-native";

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export default function SliderRaioBusca({
  value,
  min = 10,
  max = 30,
  onChange,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const [trackWidth, setTrackWidth] = useState(0);

  const percentual = useMemo(() => {
    if (max === min) return 0;
    return ((value - min) / (max - min)) * 100;
  }, [max, min, value]);

  function atualizarValor(positionX: number) {
    if (!trackWidth) return;

    const progress = clamp(positionX / trackWidth, 0, 1);
    const nextValue = Math.round(min + progress * (max - min));
    onChange(nextValue);
  }

  function handleTrackLayout(event: LayoutChangeEvent) {
    setTrackWidth(event.nativeEvent.layout.width);
  }

  return (
    <View className="mt-5 px-1">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <MapPin size={18} color="#25C552" />
          <Text className="ml-3 font-urbanist text-[18px] text-[#D9D9D9]">
            Distancia
          </Text>
        </View>

        <Text className="font-urbanist text-[18px] text-color-body">
          {value} km
        </Text>
      </View>

      <View
        className="mt-5 h-9 justify-center"
        onLayout={handleTrackLayout}
        onStartShouldSetResponderCapture={() => true}
        onMoveShouldSetResponderCapture={() => true}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(event) =>
          atualizarValor(event.nativeEvent.locationX)
        }
        onResponderMove={(event) =>
          atualizarValor(event.nativeEvent.locationX)
        }
      >
        <View pointerEvents="none" className="h-[6px] rounded-full bg-[#5A5A5A]" />
        <View
          pointerEvents="none"
          className="absolute left-0 h-[6px] rounded-full bg-[#25C552]"
          style={{ width: `${percentual}%` }}
        />
        <View
          pointerEvents="none"
          className="absolute h-5 w-5 rounded-full bg-[#25C552]"
          style={{
            left: `${percentual}%`,
            marginLeft: -10,
            shadowColor: "#25C552",
            shadowOpacity: 0.3,
            shadowRadius: 4,
            elevation: 3,
          }}
        />
      </View>
    </View>
  );
}
