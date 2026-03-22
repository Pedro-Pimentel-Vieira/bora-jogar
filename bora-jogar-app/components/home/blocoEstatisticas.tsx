import React from "react";
import { View } from "react-native";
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
    return (
        <View className='w-full h-min-[300px] bg-color-background rounded-xl l shadow-current shadow-2xl  px-4 pt-4'>
            <HeaderBloco
                tipoBloco="Estatísticas"
                onPress={() => {}}
            />
            <View className='flex flex-row justify-between items-center mb-8 mt-6'>
                <View className='flex-1'>  
                    <ImagemEstatistica/>
                </View>
                <View
  style={{ width: 160, rowGap: 10, columnGap: 8 }}
  className="flex flex-row flex-wrap"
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