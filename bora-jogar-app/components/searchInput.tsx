import { Search } from "lucide-react-native";
import { View, TextInput, Platform } from "react-native";

interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
}

export default function SearchInput({
  value,
  onChangeText,
}: SearchInputProps) {
  return (
    <View className="mx-6 my-4">
      <View className="w-full bg-[#4F4F4F] rounded-xl px-4 py-2 flex-row items-center">
        <TextInput
          className="flex-1 py-3 text-color-body font-urbanist outline-none"
          placeholder="Digite o nome do time"
          placeholderTextColor="#EDEDED"
          value={value}
          onChangeText={onChangeText}
          cursorColor="#25C552"
          selectionColor="#25C552"
          style={{
            borderWidth: 0,
          }}
        />
        <View>
          <Search color="#25C552" size={24} strokeWidth={3} />
        </View>
      </View>
    </View>
  );
}