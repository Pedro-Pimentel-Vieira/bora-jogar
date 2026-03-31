import { Search } from "lucide-react-native";
import { View, Text, TextInput } from "react-native";

export default function SearchInput() {
    return(
        <View className="mx-6 my-4">
            <View className="w-full bg-[#4F4F4F] rounded-xl px-4 py-2 flex flex-row items-center">
                <TextInput 
                    className="flex-1  py-3 text-color-body font-urbanist"
                    placeholder="Digite o nome do time"
                    placeholderTextColor="#EDEDED"
                    placeholderClassName="font-urbanist"
                />
                <View>
                    <Search color="#25C552" size={24} strokeWidth={3} />
                </View>
            </View>
        </View>
    );
}