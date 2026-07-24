import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";
import api from "@/services/axios";
import { useAuth } from "@/context/authContext";
import {
  normalizeTeamAvailability,
  TimeAvailabilityDay,
} from "@/utils/teamAvailability";

interface Anexo {
  id: number;
  file_path: string;
  bucket_id: string;
  public_url?: string | null;
  width?: number | null;
  height?: number | null;
  format: string;
  is_public: boolean;
  NO_documento: string;
}

interface TimeInfo {
  ID_time: number;
  NM_time: string;
  NM_patrono?: string;
  cor_uniforme_um?: string;
  cor_uniforme_dois?: string;
  Anexo?: Anexo | null;
  categoria?: CategoriaInfo[];
  endereco?: string | null;
  totalJogadores?: number;
}

interface ProximaPartidaBruta {
  ID_convite: number;
  DT_partida: string;
  local: string;
  aceito: boolean | null;
  ocorreu: boolean;
  ID_time_enviou: number;
  ID_time_recebeu: number;
  time_enviou: TimeInfo;
  time_recebeu: TimeInfo;
}

interface ProximaPartidaFormatada {
  ID_convite: number;
  DT_partida: string;
  local: string;
  aceito: boolean | null;
  ocorreu: boolean;
  meuTime: TimeInfo;
  adversario: TimeInfo;
}

interface ConviteBruto {
  ID_convite: number;
  DT_partida: string;
  local: string;
  aceito: boolean | null;
  ocorreu: boolean;
  ID_time_enviou: number;
  ID_time_recebeu: number;
  time_enviou: TimeInfo;
  time_recebeu: TimeInfo;
  categoriaTimeEnviou?: string | null;
  totalJogadoresTimeEnviou?: number | null;
}

interface ConviteRegistrar {
  ID_convite?: number;
  DT_partida: string;
  local: string | null;
  modalidade: string | null;
  adversario: {
    ID_time?: number;
    NM_time: string;
    foto: string | null;
  };
}

interface PartidaResumo {
  ID_partida: number;
  resultado: string;
  gols_time_um: number;
  gols_time_dois: number;
  ID_time_um: number;
  ID_time_dois: number;
  convite: { DT_partida: string; local: string; modalidade?: { modalidade: string } | null } | null;
  time_um: TimeInfo;
  time_dois: TimeInfo;
}

export interface PartidaConfirmar {
  ID_partida: number;
  resultado: string;
  confirmado: boolean;
  gols_time_um: number;
  gols_time_dois: number;
  ID_vencedor: number | null;
  ID_perdedor: number | null;
  ID_time_um: number;
  ID_time_dois: number;
  ID_time_registrou?: number | null;
  convite: { DT_partida: string; local: string; modalidade?: { modalidade: string } | null } | null;
  time_um: TimeInfo;
  time_dois: TimeInfo;
}

interface EstatisticasResumo {
  totalPartidas: number;
  totalGols: number;
  totalVitorias: number;
  jogosSemSofrerGol: number;
}


interface ModalidadeInfo {
  ID_modalidade: number;
  modalidade?: string;
}

interface TimeToModalidadeRaw {
  ID_modalidade: number;
  Modalidade?: ModalidadeInfo;
}

interface TeamResponse {
  ID_time: number;
  NM_time: string;
  anexo?: Anexo | null;
  raio?: number | null;
  coordenadas?: {
    latitude: number;
    longitude: number;
  } | null;
  totalJogadores?: number;
  cidade?: string | null;
  estado?: string | null;
  telefone?: string | null;
  NM_patrono?: string | null;
  cor_uniforme_um?: string | null;
  cor_uniforme_dois?: string | null;
  disponibilidade?: unknown;
  ID_categoria?: number | null;
  ID_modalidades?: number[] | null;
  Categoria?: CategoriaInfo | null;
  TimeToModalidade?: TimeToModalidadeRaw[] | null;
  modalidades?: ModalidadeInfo[] | null;
  proximaPartida?: ProximaPartidaBruta | null;
  ultimasPartidasCasa?: PartidaResumo[];
  ultimasPartidasFora?: PartidaResumo[];
  convitesPendentes?: ConviteBruto[];
  convitesRegistrar?: ConviteRegistrar[];
  partidasConfirmar?: PartidaConfirmar[];
  estatisticas?: EstatisticasResumo;
  favoritos?: TimeInfo[];
}

interface CategoriaInfo {
  ID_categoria: number;
  categoria: string;
}

interface TeamData {
  ID_time: number;
  NM_time: string;
  anexo?: Anexo | null;
  raio?: number;
  coordenadas?: {
    latitude: number;
    longitude: number;
  } | null;
  totalJogadores?: number;
  cidade?: string | null;
  estado?: string | null;
  telefone?: string | null;
  NM_patrono?: string | null;
  cor_uniforme_um?: string | null;
  cor_uniforme_dois?: string | null;
  disponibilidade?: TimeAvailabilityDay[];
  ID_categoria?: number | null;
  ID_modalidades?: number[];
  proximaPartida?: ProximaPartidaFormatada | null;
  ultimasPartidasCasa?: PartidaResumo[];
  ultimasPartidasFora?: PartidaResumo[];
  convitesPendentes?: ConviteBruto[];
  convitesRegistrar?: ConviteRegistrar[];
  partidasConfirmar?: PartidaConfirmar[];
  estatisticas?: EstatisticasResumo;
  favoritos?: TimeInfo[];
}

interface TeamContextData {
  team: TeamData | null;
  loading: boolean;
  fetchTeamResumo: (idUsuario: number) => Promise<void>;
  updateTeamRaio: (raio: number) => void;
  clearTeamData: () => void;
}

const TeamContext = createContext<TeamContextData | undefined>(undefined);

export function TeamProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const { token, user, loading: authLoading } = useAuth();
  const [team, setTeam] = useState<TeamData | null>(null);
  const [loading, setLoading] = useState(false);
  const teamRef = useRef<TeamData | null>(null);

  useEffect(() => {
    teamRef.current = team;
  }, [team]);

  useEffect(() => {
    if (!token) {
      setTeam(null);
      setLoading(false);
    }
  }, [token]);

  const fetchTeamResumo = useCallback(async (idUsuario: number) => {
    const hasCachedTeam = !!teamRef.current;

    try {
      if (!hasCachedTeam) {
        setLoading(true);
      }

      const response = await api.get(`/time/usuario/${idUsuario}/resumo`);
      const data = response.data as TeamResponse;

      if (!data) {
        if (!hasCachedTeam) {
          setTeam(null);
        }
        return;
      }

      let partidaFormatada: ProximaPartidaFormatada | null = null;

      if (data.proximaPartida) {
        const partida = data.proximaPartida;

        const meuTime =
          partida.time_enviou.ID_time === data.ID_time
            ? partida.time_enviou
            : partida.time_recebeu;

        const adversario =
          partida.time_enviou.ID_time === data.ID_time
            ? partida.time_recebeu
            : partida.time_enviou;

        partidaFormatada = {
          ID_convite: partida.ID_convite,
          DT_partida: partida.DT_partida,
          local: partida.local,
          aceito: partida.aceito,
          ocorreu: partida.ocorreu,
          meuTime,
          adversario,
        };
      }

      const idCategoria =
        data.ID_categoria ?? data.Categoria?.ID_categoria ?? null;

      let idModalidades: number[] = [];
      if (Array.isArray(data.ID_modalidades)) {
        idModalidades = data.ID_modalidades;
      } else if (Array.isArray(data.TimeToModalidade)) {
        idModalidades = data.TimeToModalidade
          .map((rel) => rel?.ID_modalidade ?? rel?.Modalidade?.ID_modalidade)
          .filter((id): id is number => typeof id === "number");
      } else if (Array.isArray(data.modalidades)) {
        idModalidades = data.modalidades
          .map((m) => m?.ID_modalidade)
          .filter((id): id is number => typeof id === "number");
      }

      setTeam({
        ID_time: data.ID_time,
        NM_time: data.NM_time,
        anexo: data.anexo ?? null,
        raio: data.raio ?? 10,
        coordenadas: data.coordenadas ?? null,
        totalJogadores: data.totalJogadores ?? 0,
        cidade: data.cidade ?? null,
        estado: data.estado ?? null,
        telefone: data.telefone ?? null,
        NM_patrono: data.NM_patrono ?? null,
        cor_uniforme_um: data.cor_uniforme_um ?? null,
        cor_uniforme_dois: data.cor_uniforme_dois ?? null,
        disponibilidade: normalizeTeamAvailability(data.disponibilidade),
        ID_categoria: idCategoria,
        ID_modalidades: idModalidades,
        proximaPartida: partidaFormatada,
        ultimasPartidasCasa: data.ultimasPartidasCasa ?? [],
        ultimasPartidasFora: data.ultimasPartidasFora ?? [],
        convitesPendentes: data.convitesPendentes ?? [],
        convitesRegistrar: data.convitesRegistrar ?? [],
        partidasConfirmar: data.partidasConfirmar ?? [],
        favoritos: data.favoritos ?? [],
        estatisticas: data.estatisticas ?? {
            totalPartidas: 0,
            totalGols: 0,
            totalVitorias: 0,
            jogosSemSofrerGol: 0,
        },
      });
    } catch (error) {
      console.log("Erro ao buscar resumo do time:", error);
      if (!hasCachedTeam) {
        setTeam(null);
      }
    } finally {
      if (!hasCachedTeam) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading || !token || !user?.ID_usuario) {
      return;
    }

    void fetchTeamResumo(Number(user.ID_usuario));
  }, [authLoading, token, user?.ID_usuario, fetchTeamResumo]);

  // Na função de logout, chamar essa função: clearTeamData();
  const updateTeamRaio = useCallback((raio: number) => {
    setTeam((atual) => {
      if (!atual) return atual;

      return {
        ...atual,
        raio,
      };
    });
  }, []);

  const clearTeamData = useCallback(() => {
    setTeam(null);
  }, []);

  const value = useMemo(
    () => ({
      team,
      loading,
      fetchTeamResumo,
      updateTeamRaio,
      clearTeamData,
    }),
    [team, loading, fetchTeamResumo, updateTeamRaio, clearTeamData]
  );

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useTeam() {
  const context = useContext(TeamContext);

  if (!context) {
    throw new Error("useTeam must be used within a TeamProvider");
  }

  return context;
}
