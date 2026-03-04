import { AntDesign, Entypo, MaterialIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";

// Ícones das tabs
export const HomeTabBarIcon = ({ color }: { color: string }) => (
    <Entypo name="home" size={24} color={color} />
);

export const PesquisaTabBarIcon = ({ color }: { color: string }) => (
    <AntDesign name="search" size={24} color={color} />
);

export const PerfilTabBarIcon = ({ color }: { color: string }) => (
    <MaterialIcons name="groups" size={24} color={color} />
);

// Layout das telas em que temos a tabBar (home, pesquisa e perfil)
export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{ 
                headerShown: false, // tira o header de cima
                tabBarActiveTintColor: '#25C552',  // cor dos ícones ativos
                tabBarInactiveTintColor: '#A0A0A0', // cor dos ícones inativos
                tabBarStyle: { // estilos da tabBar (cor de fundo, altura, padding)
                    backgroundColor: '#333333',  
                    height: 60, 
                    paddingTop: 12, 
                    paddingBottom: 12,
                }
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
                name="notificacoes/page"
                options={{
                    title: "Notificações",
                    href: null, // oculta da tabBar, mas ainda mostra a tabBar na tela
                }}
            />
        </Tabs>
    )
}
