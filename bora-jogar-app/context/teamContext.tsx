import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  ReactNode,
} from "react";
import api from "@/services/axios";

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
}

interface PartidaResumo {
  ID_partida: number;
  resultado: string;
  DT_partida: string;
  gols_time_um: number;
  gols_time_dois: number;
  ID_time_um: number;
  ID_time_dois: number;
  time_um: TimeInfo;
  time_dois: TimeInfo;
}

interface EstatisticasResumo {
  totalPartidas: number;
  totalGols: number;
  totalVitorias: number;
  jogosSemSofrerGol: number;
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
  proximaPartida?: ProximaPartidaBruta | null;
  ultimasPartidasCasa?: PartidaResumo[];
  ultimasPartidasFora?: PartidaResumo[];
  convitesRecebidos?: ConviteBruto[];
  convitesEnviados?: ConviteBruto[];
  convitesPendentes?: ConviteBruto[];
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
  proximaPartida?: ProximaPartidaFormatada | null;
  ultimasPartidasCasa?: PartidaResumo[];
  ultimasPartidasFora?: PartidaResumo[];
  convitesRecebidos?: ConviteBruto[];
  convitesEnviados?: ConviteBruto[];
  convitesPendentes?: ConviteBruto[];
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
  const [team, setTeam] = useState<TeamData | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchTeamResumo = useCallback(async (idUsuario: number) => {
    try {
      setLoading(true);

      const response = await api.get(`/time/usuario/${idUsuario}/resumo`);
      const data = response.data as TeamResponse;

      if (!data) {
        setTeam(null);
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

      setTeam({
        ID_time: data.ID_time,
        NM_time: data.NM_time,
        anexo: data.anexo ?? null,
        raio: data.raio ?? 10,
        coordenadas: data.coordenadas ?? null,
        totalJogadores: data.totalJogadores ?? 0,
        proximaPartida: partidaFormatada,
        ultimasPartidasCasa: data.ultimasPartidasCasa ?? [],
        ultimasPartidasFora: data.ultimasPartidasFora ?? [],
        convitesRecebidos: data.convitesRecebidos ?? [],
        convitesEnviados: data.convitesEnviados ?? [],
        convitesPendentes: data.convitesPendentes ?? [],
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
      setTeam(null);
    } finally {
      setLoading(false);
    }
  }, []);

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
