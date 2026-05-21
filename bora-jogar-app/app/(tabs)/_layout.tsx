import { useAuth } from "@/context/authContext";
import { useTeam } from "@/context/teamContext";
import { AntDesign, Entypo, MaterialIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Search, View } from "lucide-react-native";
import React from "react";
import { ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Ícones das tabs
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
              borderTopColor: '#4F4F4F',
            },
          }}
        >
            <Tabs.Screen
                name="home/page"
                options={{
                    title: "Home",
                    tabBarIcon: HomeTabBarIcon,
                    tabBarLabel: () => null,
                    tabBarStyle: { display: "none" },

                }}
            />
            <Tabs.Screen
                name="tab2/page" // Será substituida por "pesquisa/page"
                options={{
                    title: "Tab2",
                    tabBarIcon: PesquisaTabBarIcon,
                    tabBarLabel: () => null,
                }}
            />
            <Tabs.Screen
                name="perfil/page" // Ainda não é a tela que queremos, criei momentaneamente pra testar os links
                options={{
                    title: "Perfil",
                    tabBarIcon: PerfilTabBarIcon, // ícone da tab
                    tabBarLabel: () => null, // tirar o nome da tab debaixo do ícone
                }}
            />
            <Tabs.Screen
                name="perfil/editar"
                options={{
                    title: "Editar perfil",
                    href: null, // oculta da tabBar (ainda mostra a tabBar na tela)
                }}
            />
            <Tabs.Screen
                name="perfil/adicionarJogador"
                options={{
                    title: "Adicionar jogador",
                    href: null, // oculta da tabBar (ainda mostra a tabBar na tela)
                }}
            />
            <Tabs.Screen
                name="notificacoes/page"
                options={{
                    title: "Notificações",
                    href: null, // oculta da tabBar, mas ainda mostra a tabBar na tela
                }}
            />
            <Tabs.Screen
                name="convites/page"
                options={{
                    title: "Convites",
                    href: null, // oculta da tabBar, mas ainda mostra a tabBar na tela
                }}
            />
            <Tabs.Screen
                name="convites/info/page"
                options={{
                    title: "Convite Info",
                    href: null, // oculta da tabBar, mas ainda mostra a tabBar na tela
                }}
            />
            <Tabs.Screen
                name="ultimosJogos/page"
                options={{
                    title: "Últimos Jogos",
                    href: null, // oculta da tabBar, mas ainda mostra a tabBar na tela
                }}
            />

            <Tabs.Screen
                name="estatisticas/page"
                options={{
                    title: "Estatísticas",
                    href: null, // oculta da tabBar, mas ainda mostra a tabBar na tela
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
        </Tabs>
    )
}