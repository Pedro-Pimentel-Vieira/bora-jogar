import React from "react";
import { View } from "react-native";

export default function MapaEndereco({
  latitude,
  longitude,
  raioKm,
}: {
  latitude: number;
  longitude: number;
  raioKm: number;
}) {
  const diametro = Math.max(70, Math.min(170, raioKm * 12));

  return (
    <View className="relative mt-6 h-[220px] overflow-hidden rounded-2xl border border-[#4A4A4A] bg-[#2D2D2D]">
      {React.createElement("iframe", {
        src: `https://www.google.com/maps?q=${latitude},${longitude}&z=13&output=embed`,
        style: {
          border: 0,
          width: "100%",
          height: "100%",
        },
        loading: "lazy",
        referrerPolicy: "no-referrer-when-downgrade",
      })}

      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: diametro,
          height: diametro,
          marginLeft: -(diametro / 2),
          marginTop: -(diametro / 2),
          borderRadius: diametro / 2,
          backgroundColor: "rgba(37,197,82,0.18)",
          borderWidth: 2,
          borderColor: "rgba(37,197,82,0.65)",
        }}
      />

      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 14,
          height: 14,
          marginLeft: -7,
          marginTop: -7,
          borderRadius: 7,
          backgroundColor: "#25C552",
          borderWidth: 2,
          borderColor: "#EDEDED",
        }}
      />
    </View>
  );
}
