export type TimeAvailabilityDay = {
  diaSemana: string;
  manha: boolean;
  tarde: boolean;
  noite: boolean;
};

export const WEEK_DAYS = [
  { key: "segunda", label: "Segunda" },
  { key: "terca", label: "Terça" },
  { key: "quarta", label: "Quarta" },
  { key: "quinta", label: "Quinta" },
  { key: "sexta", label: "Sexta" },
  { key: "sabado", label: "Sábado" },
  { key: "domingo", label: "Domingo" },
] as const;

export function createEmptyAvailabilityDay(
  diaSemana: string
): TimeAvailabilityDay {
  return {
    diaSemana,
    manha: true,
    tarde: true,
    noite: true,
  };
}

export function normalizeTeamAvailability(
  availability: unknown
): TimeAvailabilityDay[] {
  if (!Array.isArray(availability)) {
    return [];
  }

  return availability
    .map((day) => {
      if (
        !day ||
        typeof day !== "object" ||
        typeof (day as TimeAvailabilityDay).diaSemana !== "string"
      ) {
        return null;
      }

      return {
        diaSemana: (day as TimeAvailabilityDay).diaSemana,
        manha: Boolean((day as TimeAvailabilityDay).manha),
        tarde: Boolean((day as TimeAvailabilityDay).tarde),
        noite: Boolean((day as TimeAvailabilityDay).noite),
      };
    })
    .filter((day): day is TimeAvailabilityDay => !!day)
    .filter((day) => day.manha || day.tarde || day.noite);
}

export function validateTeamAvailability(
  availability: TimeAvailabilityDay[]
): string | null {
  for (const day of availability) {
    if (!day.diaSemana.trim()) {
      return "Existe um dia de disponibilidade sem identificacao.";
    }

    if (!day.manha && !day.tarde && !day.noite) {
      return `Selecione ao menos um periodo em ${day.diaSemana}.`;
    }
  }

  return null;
}

export function formatTeamAvailability(
  availability: TimeAvailabilityDay[]
): string[] {
  return availability
    .map((day) => {
      const label =
        WEEK_DAYS.find((item) => item.key === day.diaSemana)?.label ??
        day.diaSemana;

      const periodos = [
        day.manha ? "manha" : null,
        day.tarde ? "tarde" : null,
        day.noite ? "noite" : null,
      ].filter(Boolean);

      if (!periodos.length) {
        return null;
      }

      return `${label}: ${periodos.join(", ")}`;
    })
    .filter((item): item is string => !!item);
}

export function serializeTeamAvailability(
  availability: TimeAvailabilityDay[]
): string {
  return availability
    .filter((day) => day.manha || day.tarde || day.noite)
    .map((day) => {
      const periodos = [
        day.manha ? "manha" : null,
        day.tarde ? "tarde" : null,
        day.noite ? "noite" : null,
      ].filter(Boolean);

      return `${day.diaSemana}:${periodos.join("|")}`;
    })
    .join(";");
}

export function parseTeamAvailabilityParam(
  value: string | null | undefined
): TimeAvailabilityDay[] {
  if (!value?.trim()) {
    return [];
  }

  return value
    .split(";")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const [diaSemana, periodosRaw = ""] = item.split(":");
      const periodos = periodosRaw
        .split("|")
        .map((periodo) => periodo.trim().toLowerCase())
        .filter(Boolean);

      if (!diaSemana?.trim()) {
        return null;
      }

      return {
        diaSemana: diaSemana.trim().toLowerCase(),
        manha: periodos.includes("manha"),
        tarde: periodos.includes("tarde"),
        noite: periodos.includes("noite"),
      };
    })
    .filter((item): item is TimeAvailabilityDay => !!item)
    .filter((item) => item.manha || item.tarde || item.noite);
}
