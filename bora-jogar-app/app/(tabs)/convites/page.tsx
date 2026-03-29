import Header from "@/components/header";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TelaConvites() {
	return (
		<SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
			<View className="flex-1 bg-[#333333]">
				<Header titulo="Convites" mostrarVoltar />

				<View className="flex-1 items-center justify-center px-6">
					<Text className="text-white/50 font-urbanist text-base text-center">
						Em breve, seus convites aparecerão aqui.
					</Text>
				</View>
			</View>
		</SafeAreaView>
	);
}
