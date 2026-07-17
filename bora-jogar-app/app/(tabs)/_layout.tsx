import { Entypo, MaterialIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Search } from "lucide-react-native";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const HomeTabBarIcon = ({ color }: { color: string }) => (
  <Entypo name="home" size={24} color={color} />
);

export const PesquisaTabBarIcon = ({ color }: { color: string }) => (
  <Search size={24} color={color} />
);

export const PerfilTabBarIcon = ({ color }: { color: string }) => (
  <MaterialIcons name="groups" size={24} color={color} />
);

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: "#25C552",
          tabBarInactiveTintColor: "#A0A0A0",
          tabBarStyle: {
            backgroundColor: "#333333",
            borderTopWidth: 2,
            height: 46 + insets.bottom,
            paddingTop: 8,
            paddingBottom: Math.max(insets.bottom, 8),
            borderTopColor: "#4F4F4F",
          },
        }}
      >
        <Tabs.Screen
          name="home/page"
          options={{
            title: "Home",
            tabBarIcon: HomeTabBarIcon,
            tabBarLabel: () => null,
          }}
        />
        <Tabs.Screen
          name="tab2/page"
          options={{
            title: "Tab2",
            tabBarIcon: PesquisaTabBarIcon,
            tabBarLabel: () => null,
          }}
        />
        <Tabs.Screen
          name="perfil/page"
          options={{
            title: "Perfil",
            tabBarIcon: PerfilTabBarIcon,
            tabBarLabel: () => null,
          }}
        />
        <Tabs.Screen
          name="perfil/editar"
          options={{
            title: "Editar perfil",
            href: null,
          }}
        />
        <Tabs.Screen
          name="perfil/adicionarJogador"
          options={{
            title: "Adicionar jogador",
            href: null,
          }}
        />
        <Tabs.Screen
          name="perfil/buscarJogador"
          options={{
            title: "Buscar jogador",
            href: null,
          }}
        />
        <Tabs.Screen
          name="perfil/jogador/[id]"
          options={{
            title: "Dados do jogador",
            href: null,
          }}
        />
        <Tabs.Screen
          name="perfil/editarDisponibilidade"
          options={{
            title: "Editar disponibilidade",
            href: null,
          }}
        />
        <Tabs.Screen
          name="notificacoes/page"
          options={{
            title: "Notificações",
            href: null,
          }}
        />
        <Tabs.Screen
          name="convites/page"
          options={{
            title: "Convites",
            href: null,
          }}
        />
        <Tabs.Screen
          name="convites/info/page"
          options={{
            title: "Convite Info",
            href: null,
          }}
        />
        <Tabs.Screen
          name="convites/criarConvite"
          options={{
            title: "Criar Convite",
            href: null,
          }}
        />
        <Tabs.Screen
          name="ultimosJogos/page"
          options={{
            title: "Últimos Jogos",
            href: null,
          }}
        />
        <Tabs.Screen
          name="estatisticas/page"
          options={{
            title: "Estatísticas",
            href: null,
          }}
        />
        <Tabs.Screen
          name="Financas/page"
          options={{
            title: "Finanças",
            href: null,
          }}
        />
        <Tabs.Screen
          name="Financas/registrar"
          options={{
            title: "Registrar transação",
            href: null,
          }}
        />
        <Tabs.Screen
          name="Financas/registros"
          options={{
            title: "Registros",
            href: null,
          }}
        />
        <Tabs.Screen
          name="Financas/etiquetas"
          options={{
            title: "Etiquetas",
            href: null,
          }}
        />
        <Tabs.Screen
          name="detalhes_partida/[id]/index"
          options={{
            title: "Detalhes da Partida",
            href: null,
          }}
        />
        <Tabs.Screen
          name="registrar_partida/[id]/index"
          options={{
            title: "Registrar Partida",
            href: null,
          }}
        />
        <Tabs.Screen
          name="confirmar_partida/[id]/index"
          options={{
            title: "Confirmar Partida",
            href: null,
          }}
        />
        <Tabs.Screen
          name="buscar_convidado/index"
          options={{
            title: "Buscar Convidado",
            href: null,
          }}
        />
        <Tabs.Screen
          name="buscar_convidado/novo_jogador"
          options={{
            title: "Novo Jogador Convidado",
            href: null,
          }}
        />
      </Tabs>
  );
}
