import Header from "@/components/header";
import DisponibilidadeTimeInput from "@/components/disponibilidadeTimeInput";
import MapaEndereco from "@/components/MapaEndereco";
import SliderRaioBusca from "@/components/SliderRaioBusca";
import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import api from "@/services/axios";
import {
  formatTeamAvailability,
  parseTeamAvailabilityParam,
  serializeTeamAvailability,
  TimeAvailabilityDay,
} from "@/utils/teamAvailability";
import { router, useLocalSearchParams } from "expo-router";
import { ChevronDown, Trophy, Users } from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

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
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { team, updateTeamRaio } = useTeam();
  const params = useLocalSearchParams<{
    origem?: string;
    disponibilidade?: string;
    modalidade?: string;
    categoria?: string;
    busca?: string;
  }>();

  const busca = toParam(params.busca);
  const origem = toParam(params.origem);
  const [disponibilidade, setDisponibilidade] = useState<TimeAvailabilityDay[]>(
    parseTeamAvailabilityParam(toParam(params.disponibilidade)),
  );
  const [modalidade, setModalidade] = useState(toParam(params.modalidade));
  const [categoria, setCategoria] = useState(toParam(params.categoria));
  const [raioSelecionado, setRaioSelecionado] = useState(team?.raio ?? 10);
  const [salvandoFiltros, setSalvandoFiltros] = useState(false);
  const [carregandoOpcoes, setCarregandoOpcoes] = useState(true);
  const [opcoesModalidade, setOpcoesModalidade] = useState<Opcao[]>([]);
  const [opcoesCategoria, setOpcoesCategoria] = useState<Opcao[]>([]);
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

  const resumoDisponibilidade = useMemo(
    () => formatTeamAvailability(disponibilidade).join(" | "),
    [disponibilidade],
  );

  function limparFiltros() {
    setDisponibilidade([]);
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
        pathname: origem === "home" ? "/(tabs)/home/page" : "/tab2/page",
        params: {
          ...(origem ? { origem } : {}),
          ...(busca ? { busca } : {}),
          ...(disponibilidade.length
            ? { disponibilidade: serializeTeamAvailability(disponibilidade) }
            : {}),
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
        <Header titulo="Filtros de pesquisa" mostrarVoltar={true} />

        <View className="mx-4 border-b border-[#4A4A4A]" />

        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 24, paddingBottom: 136 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="mb-10">
            <Text className="font-urbanist text-[24px] text-color-body">
              Disponibilidade
            </Text>
            <Text className="mt-1 font-urbanist text-[17px] text-[#D0D0D0]">
              Escolha os dias e periodos desejados para a partida.
            </Text>

            <View className="mt-6 rounded-2xl border border-[#4A4A4A] bg-[#343434] px-4 py-4">
              <Text className="mb-4 font-urbanist text-[16px] text-[#D9D9D9]">
                {resumoDisponibilidade || "Nenhuma disponibilidade selecionada"}
              </Text>

              <DisponibilidadeTimeInput
                value={disponibilidade}
                onChange={setDisponibilidade}
              />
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
              Distancia maxima
            </Text>
            <Text className="mt-1 font-urbanist text-[17px] text-[#D0D0D0]">
              Escolha o melhor local para encontrar adversarios.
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
                  O endereco do seu time ainda nao tem coordenadas disponiveis.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>

        <View
          className="border-t border-[#4A4A4A] bg-[#333333] px-5 pt-4"
          style={{ paddingBottom: Math.max(insets.bottom, 12) + 12 }}
        >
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
