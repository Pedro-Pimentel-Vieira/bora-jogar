import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import {
  createEmptyAvailabilityDay,
  TimeAvailabilityDay,
  WEEK_DAYS,
} from "@/utils/teamAvailability";

interface DisponibilidadeTimeInputProps {
  value: TimeAvailabilityDay[];
  onChange: (value: TimeAvailabilityDay[]) => void;
  errorMessage?: string;
}

type Periodo = "manha" | "tarde" | "noite";

export default function DisponibilidadeTimeInput({
  value,
  onChange,
  errorMessage,
}: DisponibilidadeTimeInputProps) {
  const toggleDay = (dayKey: string) => {
    const exists = value.some((item) => item.diaSemana === dayKey);

    if (exists) {
      onChange(value.filter((item) => item.diaSemana !== dayKey));
      return;
    }

    onChange([...value, createEmptyAvailabilityDay(dayKey)]);
  };

  const togglePeriodo = (dayKey: string, periodo: Periodo) => {
    onChange(
      value.map((day) => {
        if (day.diaSemana !== dayKey) {
          return day;
        }

        const proximoValor = !day[periodo];
        const totalAtivos = [day.manha, day.tarde, day.noite].filter(Boolean).length;

        if (!proximoValor && totalAtivos === 1) {
          return day;
        }

        return {
          ...day,
          [periodo]: proximoValor,
        };
      })
    );
  };

  return (
    <View>
      <Text className="text-sm font-extralight text-color-body mb-3 font-urbanist">
        Disponibilidade do time
      </Text>

      <View className="gap-3">
        {WEEK_DAYS.map((day) => {
          const selectedDay = value.find((item) => item.diaSemana === day.key);
          const isActive = !!selectedDay;

          return (
            <View
              key={day.key}
              style={{
                borderWidth: 1,
                borderColor: isActive ? "#25C552" : "#4F4F4F",
                borderRadius: 14,
                padding: 14,
                backgroundColor: isActive ? "#2D2D2D" : "#383838",
              }}
            >
              <TouchableOpacity
                className="flex-row items-center justify-between"
                onPress={() => toggleDay(day.key)}
                accessibilityRole="button"
              >
                <Text className="text-color-body font-urbanist text-base font-semibold">
                  {day.label}
                </Text>
                <Feather
                  name={isActive ? "check-square" : "square"}
                  size={22}
                  color={isActive ? "#25C552" : "#EDEDED"}
                />
              </TouchableOpacity>

              {isActive ? (
                <View className="mt-4 gap-3">
                  {(["manha", "tarde", "noite"] as Periodo[]).map((periodo) => {
                    const ativo = selectedDay[periodo];

                    return (
                      <TouchableOpacity
                        key={`${day.key}-${periodo}`}
                        className="flex-row items-center justify-between"
                        onPress={() => togglePeriodo(day.key, periodo)}
                        accessibilityRole="button"
                        style={{
                          borderWidth: 1,
                          borderColor: ativo ? "#25C552" : "#4F4F4F",
                          borderRadius: 10,
                          paddingHorizontal: 14,
                          paddingVertical: 12,
                        }}
                      >
                        <Text className="text-color-body font-urbanist text-sm">
                          {periodo.charAt(0).toUpperCase() + periodo.slice(1)}
                        </Text>
                        <Feather
                          name={ativo ? "check-square" : "square"}
                          size={20}
                          color={ativo ? "#25C552" : "#EDEDED"}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {errorMessage ? (
        <Text className="text-red-500 mt-2">{errorMessage}</Text>
      ) : null}
    </View>
  );
}
