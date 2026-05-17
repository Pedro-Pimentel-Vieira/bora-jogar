import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";

type JogoNoDia = {
  tipo?: "convite" | "partida";
  id?: number;
  dataHora?: string | Date;
  local?: string | null;
  adversario?: number;
};

export interface DiaComJogo {
  dia: string;
  jogos?: (JogoNoDia & { dataHora?: string | Date })[];
}

interface CalendarioJogosProps {
  diasComJogo?: DiaComJogo[];
  dataSelecionada?: string | null;
  onSelecionarData?: (dia: string) => void;
  textoBotao?: string;
  onPressConfirmar?: (dia: string | null) => void;
  textoBotaoCancelar?: string;
  onPressCancelar?: () => void;
}

const DIAS_SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

function criarDataLocal(ano: number, mes: number, dia: number) {
  return new Date(ano, mes, dia, 12, 0, 0, 0);
}

function formatarChaveData(data: Date) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function normalizarDia(input: string) {
  if (!input) return input;
  return input.slice(0, 10);
}

function normalizarDataDesconhecida(input: unknown) {
  if (!input) return null;

  if (input instanceof Date && !Number.isNaN(input.getTime())) {
    return formatarChaveData(input);
  }

  if (typeof input === "string") {
    const texto = input.trim();

    if (/^\d{4}-\d{2}-\d{2}/.test(texto)) {
      return texto.slice(0, 10);
    }

    const data = new Date(texto);
    if (!Number.isNaN(data.getTime())) {
      return formatarChaveData(data);
    }
  }

  return null;
}

function compararMesEAno(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export default function CalendarioJogos({
  diasComJogo = [],
  dataSelecionada,
  onSelecionarData,
  textoBotao = "OK",
  onPressConfirmar,
  textoBotaoCancelar,
  onPressCancelar,
}: Readonly<CalendarioJogosProps>) {
  const hoje = useMemo(
    () =>
      criarDataLocal(
        new Date().getFullYear(),
        new Date().getMonth(),
        new Date().getDate()
      ),
    []
  );

  const [mesExibido, setMesExibido] = useState(() => {
    if (dataSelecionada) {
      const [ano, mes, dia] = dataSelecionada.split("-").map(Number);
      return criarDataLocal(ano, mes - 1, dia);
    }

    return criarDataLocal(hoje.getFullYear(), hoje.getMonth(), 1);
  });

  const diasMarcados = useMemo(() => {
    const dias = new Set<string>();

    diasComJogo.forEach((item) => {
      const diaPrincipal = normalizarDataDesconhecida(item.dia);
      if (diaPrincipal) {
        dias.add(diaPrincipal);
      }

      item.jogos?.forEach((jogo) => {
        const diaDoJogo = normalizarDataDesconhecida(jogo.dataHora);
        if (diaDoJogo) {
          dias.add(diaDoJogo);
        }
      });
    });

    return dias;
  }, [diasComJogo]);

  const dataSelecionadaAtual = dataSelecionada ? normalizarDia(dataSelecionada) : null;

  const gradeDias = useMemo(() => {
    const inicioDoMes = criarDataLocal(
      mesExibido.getFullYear(),
      mesExibido.getMonth(),
      1
    );

    const primeiroDiaSemana = inicioDoMes.getDay();
    const inicioDaGrade = criarDataLocal(
      inicioDoMes.getFullYear(),
      inicioDoMes.getMonth(),
      1 - primeiroDiaSemana
    );

    return Array.from({ length: 42 }, (_, index) => {
      const data = criarDataLocal(
        inicioDaGrade.getFullYear(),
        inicioDaGrade.getMonth(),
        inicioDaGrade.getDate() + index
      );

      const chave = formatarChaveData(data);

      return {
        chave,
        numero: data.getDate(),
        estaNoMes: compararMesEAno(data, mesExibido),
        estaSelecionado: dataSelecionadaAtual === chave,
        temJogo: diasMarcados.has(chave),
        ehHoje: formatarChaveData(hoje) === chave,
      };
    });
  }, [dataSelecionadaAtual, diasMarcados, hoje, mesExibido]);

  function mudarMes(direcao: -1 | 1) {
    setMesExibido((atual) =>
      criarDataLocal(atual.getFullYear(), atual.getMonth() + direcao, 1)
    );
  }

  function mudarAno(direcao: -1 | 1) {
    setMesExibido((atual) =>
      criarDataLocal(atual.getFullYear() + direcao, atual.getMonth(), 1)
    );
  }

  const mesLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "short",
  })
    .format(mesExibido)
    .replace(".", "");

  return (
    <View className="w-full rounded-[28px] bg-color-background px-5 pt-6 pb-4">
      <View className="mb-7 flex-row items-center justify-between">
        <View className="flex-row items-center gap-1">
          <Pressable
            onPress={() => mudarMes(-1)}
            className="h-10 w-10 items-center justify-center"
          >
            <ChevronLeft size={18} color="#EDEDED" />
          </Pressable>

          <Text className="min-w-[72px] text-center font-urbanist text-[24px] font-medium capitalize text-color-body">
            {mesLabel}
          </Text>

          <Pressable
            onPress={() => mudarMes(1)}
            className="h-10 w-10 items-center justify-center"
          >
            <ChevronRight size={18} color="#EDEDED" />
          </Pressable>
        </View>

        <View className="flex-row items-center gap-1">
          <Pressable
            onPress={() => mudarAno(-1)}
            className="h-10 w-10 items-center justify-center"
          >
            <ChevronLeft size={18} color="#EDEDED" />
          </Pressable>

          <Text className="min-w-[64px] text-center font-urbanist text-[24px] font-medium text-color-body">
            {mesExibido.getFullYear()}
          </Text>

          <Pressable
            onPress={() => mudarAno(1)}
            className="h-10 w-10 items-center justify-center"
          >
            <ChevronRight size={18} color="#EDEDED" />
          </Pressable>
        </View>
      </View>

      <View className="mb-5 flex-row justify-between px-1">
        {DIAS_SEMANA.map((dia, index) => (
          <Text
            key={`${dia}-${index}`}
            className="w-[14%] text-center font-urbanist text-[17px] font-semibold text-color-body"
          >
            {dia}
          </Text>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {gradeDias.map((dia) => {
          return (
            <Pressable
              key={dia.chave}
              onPress={() => onSelecionarData?.(dia.chave)}
              className="w-[14%] items-center justify-center py-2"
            >
              {dia.estaSelecionado ? (
                <View className="h-11 w-11 items-center justify-center rounded-full bg-[#009E2E]">
                  <Text className="font-urbanist text-[20px] text-color-body">
                    {dia.numero}
                  </Text>
                </View>
              ) : dia.temJogo ? (
                <View className="h-11 w-11 items-center justify-center rounded-full bg-[#4F4F4F]">
                  <Text
                    className={`font-urbanist text-[20px] font-semibold ${
                      dia.estaNoMes ? "text-color-body" : "text-gray-4"
                    }`}
                  >
                    {dia.numero}
                  </Text>
                </View>
              ) : (
                <View className="h-11 w-11 items-center justify-center rounded-full">
                  <Text
                    className={`font-urbanist text-[20px] ${
                      dia.estaNoMes ? "text-color-body" : "text-[#6B6B6B]"
                    }`}
                  >
                    {dia.numero}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      <View className="mt-5 flex-row items-center justify-between">
        {textoBotaoCancelar ? (
          <Pressable onPress={onPressCancelar}>
            <Text
              className="font-urbanist text-[18px] font-medium"
              style={{ color: "#25C552" }}
            >
              {textoBotaoCancelar}
            </Text>
          </Pressable>
        ) : null}

        <Pressable onPress={() => onPressConfirmar?.(dataSelecionadaAtual)}>
          <Text
            className="font-urbanist text-[18px] font-medium"
            style={{ color: "#25C552" }}
          >
            {textoBotao}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
