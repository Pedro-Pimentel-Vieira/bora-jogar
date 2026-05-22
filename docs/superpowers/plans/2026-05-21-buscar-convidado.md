# Buscar Convidado – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar a tela de busca de jogador (convidado) acessível a partir do botão "Adicionar convidado" nas telas de registrar e confirmar partida.

**Architecture:** Nova tela `buscar_convidado/index.tsx` busca jogadores via `GET /jogador`, filtra localmente enquanto o usuário digita, e ao selecionar navega de volta para a tela de origem com os dados do jogador como route params. A tela de origem lê os params e adiciona o jogador ao estado local. As telas de registrar e confirmar também recebem `ID_time` nas chamadas de API, exigido pelo backend atualizado.

**Tech Stack:** React Native, Expo Router, TypeScript, NativeWind, API REST (axios)

---

### Task 1: Registrar rota no layout

**Files:**
- Modify: `futeba-app/app/(tabs)/_layout.tsx`

- [ ] Adicionar entrada para `buscar_convidado/index` no Tabs com `href: null`

```tsx
<Tabs.Screen
  name="buscar_convidado/index"
  options={{
    title: "Buscar Convidado",
    href: null,
  }}
/>
```

- [ ] Commit: `feat: registrar rota buscar_convidado no layout`

---

### Task 2: Criar tela buscar_convidado/index.tsx

**Files:**
- Create: `futeba-app/app/(tabs)/buscar_convidado/index.tsx`

- [ ] Criar o arquivo com busca de jogadores, lista de resultados e navegação de volta

```tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Header from "@/components/header";
import SearchInput from "@/components/searchInput";
import api from "@/services/axios";

interface Jogador {
  ID_jogador: number;
  NM_jogador: string;
  sobrenome: string;
  posicao: string | null;
  foto: string | null;
}

interface JogadorAPI {
  ID_jogador: number;
  NM_jogador: string;
  sobrenome: string;
  posicao?: string | null;
  foto?: string | null;
}

function normalizarTexto(v: string) {
  return v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export default function BuscarConvidado() {
  const { from, matchId } = useLocalSearchParams<{ from: string; matchId: string }>();

  const [busca, setBusca] = useState("");
  const [jogadores, setJogadores] = useState<Jogador[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get<JogadorAPI[]>("/jogador")
      .then((res) => {
        const lista: Jogador[] = (res.data ?? []).map((j) => ({
          ID_jogador: j.ID_jogador,
          NM_jogador: j.NM_jogador,
          sobrenome: j.sobrenome,
          posicao: j.posicao ?? null,
          foto: j.foto ?? null,
        }));
        setJogadores(lista);
      })
      .catch(() => setJogadores([]))
      .finally(() => setLoading(false));
  }, []);

  const jogadoresFiltrados = useMemo(() => {
    if (!busca.trim()) return [];
    const termo = normalizarTexto(busca);
    return jogadores.filter((j) => {
      const nomeCompleto = normalizarTexto(`${j.NM_jogador} ${j.sobrenome}`);
      return nomeCompleto.includes(termo);
    });
  }, [busca, jogadores]);

  function selecionarJogador(jogador: Jogador) {
    const destino =
      from === "confirmar"
        ? "/(tabs)/confirmar_partida/[id]"
        : "/(tabs)/registrar_partida/[id]";

    router.navigate({
      pathname: destino as any,
      params: {
        id: matchId,
        convidadoId: String(jogador.ID_jogador),
        convidadoNome: jogador.NM_jogador,
        convidadoSobrenome: jogador.sobrenome,
        convidadoPosicao: jogador.posicao ?? "",
        convidadoFoto: jogador.foto ?? "",
      },
    });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
      <Header titulo="Adicionar convidado" mostrarVoltar onPressVoltar={() => router.back()} />

      <SearchInput value={busca} onChangeText={setBusca} />

      {loading ? (
        <ActivityIndicator color="#25C552" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {busca.trim().length === 0 ? (
            <View style={{ alignItems: "center", marginTop: 60, gap: 12 }}>
              <MaterialCommunityIcons name="account-search-outline" size={48} color="#555555" />
              <Text style={{ color: "#888888", fontSize: 15, textAlign: "center" }}>
                Digite o nome do jogador para buscar
              </Text>
            </View>
          ) : jogadoresFiltrados.length === 0 ? (
            <View style={{ alignItems: "center", marginTop: 60, gap: 12 }}>
              <MaterialCommunityIcons name="account-off-outline" size={48} color="#555555" />
              <Text style={{ color: "#888888", fontSize: 15, textAlign: "center" }}>
                Nenhum jogador encontrado
              </Text>
            </View>
          ) : (
            jogadoresFiltrados.map((jogador) => (
              <TouchableOpacity
                key={jogador.ID_jogador}
                onPress={() => selecionarJogador(jogador)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: "#444444",
                  gap: 14,
                }}
              >
                {jogador.foto ? (
                  <Image
                    source={{ uri: jogador.foto }}
                    style={{ width: 46, height: 46, borderRadius: 23 }}
                  />
                ) : (
                  <View
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 23,
                      backgroundColor: "#4F4F4F",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <FontAwesome name="user" size={22} color="#EDEDED" />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#EDEDED", fontSize: 15, fontWeight: "600" }}>
                    {jogador.NM_jogador} {jogador.sobrenome}
                  </Text>
                  <Text style={{ color: "#AAAAAA", fontSize: 13 }}>
                    {jogador.posicao ?? "Sem posição"}
                  </Text>
                </View>
                <MaterialCommunityIcons name="account-plus-outline" size={22} color="#25C552" />
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
```

- [ ] Commit: `feat: criar tela buscar_convidado`

---

### Task 3: Atualizar registrar_partida

**Files:**
- Modify: `futeba-app/app/(tabs)/registrar_partida/[id]/index.tsx`

- [ ] Adicionar params `convidadoId/convidadoNome/etc` ao `useLocalSearchParams`
- [ ] Adicionar `useRef` para rastrear último convidado processado
- [ ] Adicionar `useEffect` que reage ao `convidadoId` e insere jogador no estado
- [ ] Atualizar botão "Adicionar convidado" para navegar para `buscar_convidado`
- [ ] Adicionar `ID_time: team!.ID_time` nas chamadas de API de jogadores

- [ ] Commit: `feat: integrar buscar_convidado em registrar_partida`

---

### Task 4: Atualizar confirmar_partida

**Files:**
- Modify: `futeba-app/app/(tabs)/confirmar_partida/[id]/index.tsx`

- [ ] Mesmas mudanças da Task 3, adaptadas para `confirmar_partida`
- [ ] `from: "confirmar"` no navigate para buscar_convidado

- [ ] Commit: `feat: integrar buscar_convidado em confirmar_partida`
