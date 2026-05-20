import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import { router } from "expo-router";

interface ConviteParaRegistrarProps {
  readonly ID_convite?: number;
  readonly DT_partida: string;
  readonly nomeTime1: string;
  readonly nomeTime2: string;
  readonly fotoTime1?: string | null;
  readonly fotoTime2?: string | null;
  readonly participantes: number;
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
    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.3)", alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 12 }}>
        {nome.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

export default function ConviteParaRegistrar({
  ID_convite,
  DT_partida,
  nomeTime1,
  nomeTime2,
  fotoTime1,
  fotoTime2,
  participantes,
}: ConviteParaRegistrarProps) {
  const date = new Date(DT_partida);
  const optionsDate: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" };
  const formattedDate = date.toLocaleDateString("pt-BR", optionsDate).replace(".", "").toLowerCase();
  const optionsTime: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hour12: false };
  const startTimeStr = date.toLocaleTimeString("pt-BR", optionsTime);
  const resultadoData = `${formattedDate} · ${startTimeStr} · ${participantes} participantes`;

  return (
    <View style={{ backgroundColor: "#25C552", borderRadius: 12, overflow: "hidden" }}>
      <View style={{ gap: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, paddingBottom: 16, paddingTop: 24, width: "100%" }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", width: "100%" }}>
          <View style={{ width: 110, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
            <Text
              style={{ color: "#fff", fontSize: 14, fontWeight: "bold", textAlign: "right", maxWidth: 72 }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {nomeTime1}
            </Text>
            <EscudoTime nome={nomeTime1} foto={fotoTime1} />
            <Text style={{ color: "#fff", fontSize: 14, fontWeight: "bold", marginRight: 8 }}>-</Text>
          </View>

          <View>
            <Text style={{ color: "#fff", fontSize: 14, fontWeight: "bold" }}>X</Text>
          </View>

          <View style={{ width: 110, flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 8, marginLeft: 8 }}>
            <Text style={{ color: "#fff", fontSize: 14, fontWeight: "bold", marginRight: 8 }}>-</Text>
            <EscudoTime nome={nomeTime2} foto={fotoTime2} />
            <Text
              style={{ color: "#fff", fontSize: 14, fontWeight: "bold", textAlign: "left", maxWidth: 72 }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {nomeTime2}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.3)", width: "100%" }} />

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, width: "100%" }}>
        <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 12, flex: 1, marginRight: 12 }} numberOfLines={1} ellipsizeMode="tail">
          {resultadoData}
        </Text>
        <TouchableOpacity onPress={() => router.push(`/(tabs)/registrar_partida/${ID_convite}` as any)}>
          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700", textDecorationLine: "underline" }}>
            Registrar
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
