import React from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import HeaderBloco from "./headerBloco";
import QuadradoEstatistico from "./quadradoEstatistico";
import ImagemEstatistica from "./imagemEstatistica";

interface BlocoEstatisticasProps {
  readonly totalPartidas: number;
  readonly totalGols: number;
  readonly totalVitorias: number;
  readonly jogosSemSofrerGol: number;
}

export default function BlocoEstatisticas({
  totalPartidas,
  totalGols,
  totalVitorias,
  jogosSemSofrerGol
}: BlocoEstatisticasProps) {
  const router = useRouter();

  return (
    <View className="w-full min-h-[300px] bg-color-background rounded-xl shadow-current shadow-2xl px-4 pt-4">
      <HeaderBloco
        tipoBloco="Estatísticas"
        onPress={() => router.push('/estatisticas/page')}
      />

      <View className="flex-row justify-between items-center mt-6 mb-8 gap-3">
        <View className="flex-1">
          <ImagemEstatistica />
        </View>

        <View
          className="flex-row flex-wrap justify-between"
          style={{ width: 190, rowGap: 10 }}
        >
          <QuadradoEstatistico
            tipoEstatistica="Partidas"
            numero={String(totalPartidas)}
          />

          <QuadradoEstatistico
            tipoEstatistica="Vitórias"
            numero={String(totalVitorias)}
          />

          <QuadradoEstatistico
            tipoEstatistica="Gols marcados"
            numero={String(totalGols)}
          />

          <QuadradoEstatistico
            tipoEstatistica="Sem sofrer gols"
            numero={String(jogosSemSofrerGol)}
          />
        </View>
      </View>
    </View>
  );
}