import Header from "@/components/header";
import MapaEndereco from "@/components/MapaEndereco";
import SliderRaioBusca from "@/components/SliderRaioBusca";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import { router, useLocalSearchParams } from "expo-router";
import {
  CalendarDays,
  ChevronDown,
  Clock3,
  Trophy,
  Users,
} from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Opcao = {
  label: string;
  value: string;
};

type ModalidadeResponse = {
  ID_modalidade: number;
  modalidade: string;
};

type CategoriaResponse = {
  ID_categoria: number;
  categoria: string;
};

const diasSemana: Opcao[] = [
  { label: "Seg", value: "seg" },
  { label: "Ter", value: "ter" },
  { label: "Qua", value: "qua" },
  { label: "Qui", value: "qui" },
  { label: "Sex", value: "sex" },
  { label: "Sab", value: "sab" },
  { label: "Dom", value: "dom" },
];


function toParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function CaixaFiltro({
  icon,
  titulo,
  valor,
  placeholder,
  onPress,
}: {
  icon: React.ReactNode;
  titulo: string;
  valor?: string;
  placeholder: string;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      className="rounded-2xl border border-[#4A4A4A] bg-[#343434]"
    >
      <View className="flex-row items-center px-4 py-4">
        <View className="mr-3">{icon}</View>

        <View className="flex-1">
          <Text className="font-urbanist text-[16px] text-[#D9D9D9]">
            {titulo}
          </Text>
          <Text className="mt-1 font-urbanist text-[16px] text-[#F5F5F5]">
            {valor?.trim() ? valor : placeholder}
          </Text>
        </View>

        <ChevronDown size={18} color="#EDEDED" />
      </View>
    </TouchableOpacity>
  );
}

export default function FiltrosBusca() {
  const { user } = useAuth();
  const { team, updateTeamRaio } = useTeam();
  const params = useLocalSearchParams<{
    dias?: string;
    horario?: string;
    modalidade?: string;
    categoria?: string;
    busca?: string;
  }>();

  const busca = toParam(params.busca);
  const [diasSelecionados, setDiasSelecionados] = useState<string[]>(
    toParam(params.dias)
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  );
  const [horario, setHorario] = useState(toParam(params.horario));
  const [modalidade, setModalidade] = useState(toParam(params.modalidade));
  const [categoria, setCategoria] = useState(toParam(params.categoria));
  const [raioSelecionado, setRaioSelecionado] = useState(team?.raio ?? 10);
  const [salvandoFiltros, setSalvandoFiltros] = useState(false);
  const [carregandoOpcoes, setCarregandoOpcoes] = useState(true);
  const [opcoesModalidade, setOpcoesModalidade] = useState<Opcao[]>([]);
  const [opcoesCategoria, setOpcoesCategoria] = useState<Opcao[]>([]);
  const [mostrarDias, setMostrarDias] = useState(false);
  const [mostrarModalidades, setMostrarModalidades] = useState(false);
  const [mostrarCategorias, setMostrarCategorias] = useState(false);
  const latitude = team?.coordenadas?.latitude;
  const longitude = team?.coordenadas?.longitude;
  const raioKm = raioSelecionado;
  const temCoordenadas =
    typeof latitude === "number" && typeof longitude === "number";

  useEffect(() => {
    if (typeof team?.raio === "number") {
      setRaioSelecionado(team.raio);
    }
  }, [team?.raio]);

  useEffect(() => {
    let ativo = true;

    async function carregarOpcoes() {
      try {
        setCarregandoOpcoes(true);

        const [modalidadesResponse, categoriasResponse] = await Promise.all([
          api.get<ModalidadeResponse[]>("/time/modalidades"),
          api.get<CategoriaResponse[]>("/time/categorias"),
        ]);

        if (!ativo) return;

        setOpcoesModalidade(
          (modalidadesResponse.data ?? []).map((item) => ({
            label: item.modalidade,
            value: item.modalidade,
          })),
        );

        setOpcoesCategoria(
          (categoriasResponse.data ?? []).map((item) => ({
            label: item.categoria,
            value: item.categoria,
          })),
        );
      } catch (error) {
        console.log("Erro ao carregar categorias e modalidades:", error);

        if (!ativo) return;

        setOpcoesModalidade([]);
        setOpcoesCategoria([]);
      } finally {
        if (ativo) {
          setCarregandoOpcoes(false);
        }
      }
    }

    carregarOpcoes();

    return () => {
      ativo = false;
    };
  }, []);

  const resumoDias = useMemo(() => {
    if (!diasSelecionados.length) return "";

    return diasSemana
      .filter((dia) => diasSelecionados.includes(dia.value))
      .map((dia) => dia.label)
      .join(", ");
  }, [diasSelecionados]);

  function toggleDia(value: string) {
    setDiasSelecionados((atual) =>
      atual.includes(value)
        ? atual.filter((dia) => dia !== value)
        : [...atual, value],
    );
  }

  function limparFiltros() {
    setDiasSelecionados([]);
    setHorario("");
    setModalidade("");
    setCategoria("");
  }

  async function aplicarFiltros() {
    try {
      setSalvandoFiltros(true);

      if (user?.ID_usuario) {
        await api.patch(`/time/usuario/${user.ID_usuario}/raio`, {
          raio: raioSelecionado,
        });

        updateTeamRaio(raioSelecionado);
      }

      router.replace({
        pathname: "/tab2/page",
        params: {
          ...(busca ? { busca } : {}),
          ...(diasSelecionados.length ? { dias: diasSelecionados.join(",") } : {}),
          ...(horario.trim() ? { horario: horario.trim() } : {}),
          ...(modalidade ? { modalidade } : {}),
          ...(categoria ? { categoria } : {}),
        },
      });
    } finally {
      setSalvandoFiltros(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <View style={{ flex: 1, backgroundColor: "#333333" }}>
        <Header
          titulo="Filtros de pesquisa"
          mostrarVoltar={true}
        />

        <View className="mx-4 border-b border-[#4A4A4A]" />

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 24, paddingBottom: 136 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-10">
            <Text className="font-urbanist text-[24px] text-color-body">Data</Text>
            <Text className="mt-1 font-urbanist text-[17px] text-[#D0D0D0]">
              Escolha os melhores dias para a partida.
            </Text>

            <View className="mt-6">
              <CaixaFiltro
                icon={<CalendarDays size={20} color="#25C552" />}
                titulo="Dias da semana"
                valor={resumoDias}
                placeholder="Selecione os dias"
                onPress={() => setMostrarDias((valor) => !valor)}
              />
            </View>

            {mostrarDias ? (
              <View className="mt-4 flex-row flex-wrap gap-3">
                {diasSemana.map((dia) => {
                  const ativo = diasSelecionados.includes(dia.value);

                  return (
                    <Pressable
                      key={dia.value}
                      onPress={() => toggleDia(dia.value)}
                      className={`rounded-full border px-4 py-2 ${
                        ativo
                          ? "border-[#25C552] bg-[#196830]"
                          : "border-[#4A4A4A] bg-[#3A3A3A]"
                      }`}
                    >
                      <Text className="font-urbanist text-[15px] text-color-body">
                        {dia.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          <View className="mb-10">
            <Text className="font-urbanist text-[24px] text-color-body">Horário</Text>
            <Text className="mt-1 font-urbanist text-[17px] text-[#D0D0D0]">
              Escolha os melhores horários para a partida.
            </Text>

            <View className="mt-6 rounded-2xl border border-[#4A4A4A] bg-[#343434] px-4 py-4">
              <View className="flex-row items-start">
                <Clock3 size={20} color="#25C552" />
                <View className="ml-3 flex-1">
                  <Text className="font-urbanist text-[16px] text-[#D9D9D9]">
                    Horário (HH:MM)
                  </Text>
                  <TextInput
                    value={horario}
                    onChangeText={setHorario}
                    placeholder="12:00, 15:00, 19:00"
                    placeholderTextColor="#EDEDED"
                    className="mt-1 p-0 font-urbanist text-[16px] text-color-body"
                    cursorColor="#25C552"
                  />
                </View>
              </View>
            </View>
          </View>

          <View className="mb-10">
            <Text className="font-urbanist text-[24px] text-color-body">
              Modalidade
            </Text>
            <Text className="mt-1 font-urbanist text-[17px] text-[#D0D0D0]">
              Escolha a modalidade da partida.
            </Text>

            <View className="mt-6">
              <CaixaFiltro
                icon={<Trophy size={20} color="#25C552" />}
                titulo="Modalidade"
                valor={modalidade}
                placeholder="Selecione uma modalidade"
                onPress={() => setMostrarModalidades((valor) => !valor)}
              />
            </View>

            {mostrarModalidades ? (
              <View className="mt-4 gap-3">
                {carregandoOpcoes ? (
                  <Text className="font-urbanist text-[16px] text-[#D0D0D0]">
                    Carregando modalidades...
                  </Text>
                ) : null}

                {!carregandoOpcoes && !opcoesModalidade.length ? (
                  <Text className="font-urbanist text-[16px] text-[#D0D0D0]">
                    Nenhuma modalidade disponivel.
                  </Text>
                ) : null}

                {opcoesModalidade.map((item) => {
                  const ativo = item.value === modalidade;

                  return (
                    <TouchableOpacity
                      key={item.value}
                      activeOpacity={0.85}
                      onPress={() => {
                        setModalidade(item.value);
                        setMostrarModalidades(false);
                      }}
                      className={`rounded-2xl border px-4 py-4 ${
                        ativo
                          ? "border-[#25C552] bg-[#196830]"
                          : "border-[#4A4A4A] bg-[#343434]"
                      }`}
                    >
                      <Text className="font-urbanist text-[16px] text-color-body">
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
          </View>

          <View className="mb-10">
            <Text className="font-urbanist text-[24px] text-color-body">
              Categoria
            </Text>
            <Text className="mt-1 font-urbanist text-[17px] text-[#D0D0D0]">
              Escolha a categoria da partida.
            </Text>

            <View className="mt-6">
              <CaixaFiltro
                icon={<Users size={20} color="#25C552" />}
                titulo="Categoria"
                valor={categoria}
                placeholder="Selecione uma categoria"
                onPress={() => setMostrarCategorias((valor) => !valor)}
              />
            </View>

            {mostrarCategorias ? (
              <View className="mt-4 gap-3">
                {carregandoOpcoes ? (
                  <Text className="font-urbanist text-[16px] text-[#D0D0D0]">
                    Carregando categorias...
                  </Text>
                ) : null}

                {!carregandoOpcoes && !opcoesCategoria.length ? (
                  <Text className="font-urbanist text-[16px] text-[#D0D0D0]">
                    Nenhuma categoria disponivel.
                  </Text>
                ) : null}

                {opcoesCategoria.map((item) => {
                  const ativo = item.value === categoria;

                  return (
                    <TouchableOpacity
                      key={item.value}
                      activeOpacity={0.85}
                      onPress={() => {
                        setCategoria(item.value);
                        setMostrarCategorias(false);
                      }}
                      className={`rounded-2xl border px-4 py-4 ${
                        ativo
                          ? "border-[#25C552] bg-[#196830]"
                          : "border-[#4A4A4A] bg-[#343434]"
                      }`}
                    >
                      <Text className="font-urbanist text-[16px] text-color-body">
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
          </View>

          <View className="mb-10">
            <Text className="font-urbanist text-[24px] text-color-body">
              Distância máxima
            </Text>
            <Text className="mt-1 font-urbanist text-[17px] text-[#D0D0D0]">
              Escolha o melhor local para encontrar adversários.
            </Text>

            {temCoordenadas ? (
              <>
                <MapaEndereco
                  latitude={latitude}
                  longitude={longitude}
                  raioKm={raioKm}
                />
                <SliderRaioBusca
                  value={raioSelecionado}
                  min={10}
                  max={30}
                  onChange={setRaioSelecionado}
                />
              </>
            ) : (
              <View className="mt-6 h-[120px] items-center justify-center rounded-2xl border border-[#4A4A4A] bg-[#343434] px-4">
                <Text className="text-center font-urbanist text-[16px] text-[#D0D0D0]">
                  O endereço do seu time ainda não tem coordenadas disponíveis.
                </Text>
              </View>
            )}
          </View>

        </ScrollView>

        <View className="border-t border-[#4A4A4A] bg-[#333333] px-5 pb-6 pt-4">
          <View className="flex-row items-center justify-between">
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={limparFiltros}
              className="flex-1 py-4 pr-4"
            >
              <Text className="font-urbanist text-[15px] text-[#EDEDED] underline">
                Remover filtros
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.9}
              onPress={aplicarFiltros}
              disabled={salvandoFiltros}
              className="min-w-[170px] items-center rounded-2xl bg-[#25C552] px-6 py-4"
            >
              <Text className="font-urbanist text-[17px] font-bold text-[#163020]">
                {salvandoFiltros ? "Salvando..." : "Mostrar times"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
