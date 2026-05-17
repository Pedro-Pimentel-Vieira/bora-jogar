import { TouchableOpacity, Text, ActivityIndicator, View } from "react-native";
import React from "react";
import { useTheme } from "@/context/themeContext";

// Componente de botão reutilizável
// O botão pode ser usado em qualquer lugar do aplicativo
// O botão tem duas variantes: primária e secundária
interface BotaoProps {
    texto: string;
    variant?: 'primary' | 'secondary' | 'tertiary';
    onPress: () => void;
    estaSubmetendo: boolean;
}

// O botão primário tem fundo verde e texto preto
// O botão secundário tem fundo transparente e texto branco
export default function Botao({ texto, variant = 'primary', onPress, estaSubmetendo }: Readonly<BotaoProps>) {
    const { brandColor } = useTheme();

    const getButtonStyle = () => {
        switch (variant) {
            case 'primary':
                return 'bg-brand-primary';
            case 'secondary':
                return 'border border-brand-primary';
            case 'tertiary': 
                return 'border border-gray-1';
            default:
                return 'bg-blue-500';
        }
    };

    const getTextStyle = () => {
        switch (variant) {
            case 'primary':
                return 'text-color-background';
            case 'secondary':
                return 'text-color-body';
            case 'tertiary':
                return 'text-color-body'
            default:
                return 'text-white';
        }
    };

    const spinnerColor = variant === 'primary' ? '#1A1A1A' : brandColor;

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={estaSubmetendo}
            className={`w-full h-12 rounded-lg justify-center items-center ${getButtonStyle()}`}
        >
            {estaSubmetendo ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <ActivityIndicator size="small" color={spinnerColor} />
                    <Text className={`text-base font-medium font-urbanist text-center ${getTextStyle()}`}>{texto}</Text>
                </View>
            ) : (
                <Text className={`text-base font-medium font-urbanist text-center ${getTextStyle()}`}>{texto}</Text>
            )}
        </TouchableOpacity>
    );
}
