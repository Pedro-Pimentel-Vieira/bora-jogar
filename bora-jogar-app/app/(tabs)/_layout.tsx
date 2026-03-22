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
    </Tabs>
  );
}