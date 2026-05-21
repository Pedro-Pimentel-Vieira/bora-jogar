import React from "react";
import { TouchableOpacity, View } from "react-native";
import { Entypo, MaterialIcons } from "@expo/vector-icons";
import { router, usePathname } from "expo-router";
import { Search } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/context/themeContext";

export default function HomeBottomBar() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { brandColor } = useTheme();

  const activeColor = brandColor;
  const inactiveColor = "#A0A0A0";

  function getColor(route: string) {
    return pathname === route ? activeColor : inactiveColor;
  }

  return (
    <View
      style={{
        backgroundColor: "#333333",
        borderTopWidth: 2,
        borderTopColor: "#4F4F4F",
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
        paddingTop: 8,
        paddingBottom: Math.max(insets.bottom, 8),
        height: 46 + insets.bottom,
      }}
    >
      <TouchableOpacity onPress={() => router.replace("/home/page")}>
        <Entypo name="home" size={24} color={getColor("/home/page")} />
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace("/tab2/page")}>
        <Search size={24} color={getColor("/tab2/page")} />
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace("/perfil/page")}>
        <MaterialIcons
          name="groups"
          size={24}
          color={getColor("/perfil/page")}
        />
      </TouchableOpacity>
    </View>
  );
}
