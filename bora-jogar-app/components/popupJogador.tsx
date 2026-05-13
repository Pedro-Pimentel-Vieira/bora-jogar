import React from "react";
import { View, Text, Image, TouchableOpacity } from "react-native";
import Modal from "react-native-modal";
import { FontAwesome } from "@expo/vector-icons";
import { MaterialCommunityIcons } from "@expo/vector-icons";

interface JogadorPopup {
  NM_jogador: string;
  sobrenome: string;
  posicao: string | null;
  foto: string | null;
}

interface PopupJogadorProps {
  isVisible: boolean;
  onClose: () => void;
  jogador: JogadorPopup | null;
  gols?: number;
  assistencias?: number;
  defesas?: number;
  finalizacoes?: number;
}

interface StatRowProps {
  icone: string;
  rotulo: string;
  valor: number;
}

function StatRow({ icone, rotulo, valor }: StatRowProps) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: "#444444",
      }}
    >
      <Text style={{ color: "#EDEDED", fontSize: 15 }}>{rotulo}</Text>
      <Text style={{ color: "#EDEDED", fontSize: 15, fontWeight: "700" }}>
        {valor}
      </Text>
    </View>
  );
}

export default function PopupJogador({
  isVisible,
  onClose,
  jogador,
  gols = 0,
  assistencias = 0,
  defesas = 0,
  finalizacoes = 0,
}: PopupJogadorProps) {
  if (!jogador) return null;

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      animationIn="slideInUp"
      animationOut="slideOutDown"
      backdropOpacity={0.6}
    >
      <View
        style={{
          backgroundColor: "#1E1E1E",
          borderRadius: 12,
          paddingHorizontal: 24,
          paddingTop: 28,
          paddingBottom: 20,
        }}
      >
        {/* Foto e info do jogador */}
        <View style={{ alignItems: "center", marginBottom: 20 }}>
          {jogador.foto ? (
            <Image
              source={{ uri: jogador.foto }}
              style={{ width: 80, height: 80, borderRadius: 40, marginBottom: 12 }}
            />
          ) : (
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 40,
                backgroundColor: "#4F4F4F",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 12,
              }}
            >
              <FontAwesome name="user" size={36} color="#EDEDED" />
            </View>
          )}
          <Text style={{ color: "#EDEDED", fontSize: 18, fontWeight: "700" }}>
            {jogador.NM_jogador} {jogador.sobrenome}
          </Text>
          <Text style={{ color: "#AAAAAA", fontSize: 14, marginTop: 2 }}>
            {jogador.posicao ?? "Sem posição"}
          </Text>
        </View>

        {/* Estatísticas */}
        <StatRow rotulo="Gols" icone="soccer" valor={gols} />
        <StatRow rotulo="Assistências" icone="account-arrow-right-outline" valor={assistencias} />
        <StatRow rotulo="Defesas" icone="shield-check-outline" valor={defesas} />
        <StatRow rotulo="Finalizações" icone="bullseye-arrow" valor={finalizacoes} />

        {/* Botão Ok */}
        <TouchableOpacity
          onPress={onClose}
          style={{
            marginTop: 24,
            backgroundColor: "#25C552",
            borderRadius: 8,
            paddingVertical: 14,
            alignItems: "center",
          }}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "700" }}>
            Ok
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}
