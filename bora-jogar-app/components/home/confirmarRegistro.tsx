import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import { router } from "expo-router";

interface ConfirmarRegistroProps {
  readonly ID_partida: number;
  readonly DT_partida?: string | null;
  readonly nomeTime1: string;
  readonly nomeTime2: string;
  readonly fotoTime1?: string | null;
  readonly fotoTime2?: string | null;
  readonly golsTime1: number;
  readonly golsTime2: number;
  readonly onPress?: () => void;
}

function EscudoTime({ nome, foto }: { readonly nome: string; readonly foto?: string | null }) {
  if (foto) {
    return (
      <Image
        source={{ uri: foto }}
        style={{ width: 28, height: 28, borderRadius: 14 }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.15)", alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "#333", fontWeight: "bold", fontSize: 12 }}>
        {nome.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

export default function ConfirmarRegistro({
  ID_partida,
  DT_partida,
  nomeTime1,
  nomeTime2,
  fotoTime1,
  fotoTime2,
  golsTime1,
  golsTime2,
  onPress,
}: ConfirmarRegistroProps) {
  const optionsDate: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" };
  const optionsTime: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hour12: false };

  let infoStr = "—";
  if (DT_partida) {
    const date = new Date(DT_partida);
    const formattedDate = date.toLocaleDateString("pt-BR", optionsDate).replace(".", "").toLowerCase();
    const startTimeStr = date.toLocaleTimeString("pt-BR", optionsTime);
    infoStr = `${formattedDate} · ${startTimeStr}`;
  }

  return (
    <View style={{ backgroundColor: "#FFB800", borderRadius: 12, overflow: "hidden" }}>
      <View style={{ gap: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, paddingBottom: 16, paddingTop: 24, width: "100%" }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", width: "100%" }}>
          <View style={{ width: 110, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
            <Text
              style={{ color: "#1A1A1A", fontSize: 14, fontWeight: "bold", textAlign: "right", maxWidth: 72 }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {nomeTime1}
            </Text>
            <EscudoTime nome={nomeTime1} foto={fotoTime1} />
            <Text style={{ color: "#1A1A1A", fontSize: 16, fontWeight: "bold", marginRight: 4 }}>{golsTime1}</Text>
          </View>

          <View>
            <Text style={{ color: "#1A1A1A", fontSize: 14, fontWeight: "bold" }}>X</Text>
          </View>

          <View style={{ width: 110, flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 8, marginLeft: 4 }}>
            <Text style={{ color: "#1A1A1A", fontSize: 16, fontWeight: "bold", marginLeft: 4 }}>{golsTime2}</Text>
            <EscudoTime nome={nomeTime2} foto={fotoTime2} />
            <Text
              style={{ color: "#1A1A1A", fontSize: 14, fontWeight: "bold", textAlign: "left", maxWidth: 72 }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {nomeTime2}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ borderTopWidth: 1, borderTopColor: "rgba(0,0,0,0.15)", width: "100%" }} />

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, width: "100%" }}>
        <Text style={{ color: "rgba(0,0,0,0.6)", fontSize: 12, flex: 1, marginRight: 12 }} numberOfLines={1} ellipsizeMode="tail">
          {infoStr}
        </Text>
        <TouchableOpacity onPress={onPress ?? (() => router.push(`/(tabs)/confirmar_partida/${ID_partida}` as any))}>
          <Text style={{ color: "#1A1A1A", fontSize: 12, fontWeight: "700", textDecorationLine: "underline" }}>
            Confirmar registro
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
