import { Search } from "lucide-react-native";
import { View, TextInput, Platform } from "react-native";
import { useTheme } from "@/context/themeContext";

interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

export default function SearchInput({
  value,
  onChangeText,
  placeholder = "Digite o nome do time",
}: SearchInputProps) {
  const { brandColor } = useTheme();

  return (
    <View className="mx-6 my-4">
      <View className="w-full bg-[#4F4F4F] rounded-xl px-4 py-2 flex-row items-center">
        <TextInput
          className="flex-1 py-3 text-color-body font-urbanist outline-none"
          placeholder={placeholder}
          placeholderTextColor="#EDEDED"
          value={value}
          onChangeText={onChangeText}
          cursorColor={brandColor}
          selectionColor={brandColor}
          style={{
            borderWidth: 0,
          }}
        />
        <View>
          <Search color={brandColor} size={24} strokeWidth={3} />
        </View>
      </View>
    </View>
  );
}
