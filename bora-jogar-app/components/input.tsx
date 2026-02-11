import React, { forwardRef, useState } from 'react';
import { View, Text, TextInput, TextInputProps, TouchableOpacity } from 'react-native';
import Svg, { ClipPath, Defs, Path, G } from 'react-native-svg';

// Componente de input reutilizável
// O input pode ser usado em qualquer lugar do aplicativo
interface InputProps extends TextInputProps {
    label: string;
    secure?: boolean;
    semMargem?: boolean;
}

// O input tem um label e pode ser usado como senha caso secure true
// O input tem um ícone de olho para mostrar ou esconder a senha
const Input = forwardRef<TextInput, InputProps>(({ label, secure = false, semMargem, ...rest }, ref) => {
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);

    const togglePasswordVisibility = () => {
        setIsPasswordVisible(prev => !prev);
    };

    return (
        <View className="w-full">
            <Text className="text-sm font-extralight text-color-body mb-1 font-urbanist">{label}</Text>
            <View className={`flex-row items-center border-2 border-gray-1 rounded-lg px-4 ${semMargem ? '' : 'mt-2'}`}>
                <TextInput
                    className="flex-1 py-3 text-color-body"
                    secureTextEntry={secure && !isPasswordVisible}
                    placeholderTextColor="#EDEDED"
                    cursorColor={"#25C552"}
                    ref={ref}
                    {...rest}
                />
                {secure && (
                    <TouchableOpacity onPress={togglePasswordVisibility}>
                        {isPasswordVisible ? (
                            <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <G clip-path="url(#clip0_99_866)">
                            <Path d="M12 6C15.79 6 19.17 8.13 20.82 11.5C19.17 14.87 15.79 17 12 17C8.21 17 4.83 14.87 3.18 11.5C4.83 8.13 8.21 6 12 6ZM12 4C7 4 2.73 7.11 1 11.5C2.73 15.89 7 19 12 19C17 19 21.27 15.89 23 11.5C21.27 7.11 17 4 12 4ZM12 9C13.38 9 14.5 10.12 14.5 11.5C14.5 12.88 13.38 14 12 14C10.62 14 9.5 12.88 9.5 11.5C9.5 10.12 10.62 9 12 9ZM12 7C9.52 7 7.5 9.02 7.5 11.5C7.5 13.98 9.52 16 12 16C14.48 16 16.5 13.98 16.5 11.5C16.5 9.02 14.48 7 12 7Z" fill="#E8EAED"/>
                            </G>
                            <Defs>
                            <ClipPath id="clip0_99_866">
                            </ClipPath>
                            </Defs>
                            </Svg>                        
                        ) : (
                            <Svg width="18" height="19" viewBox="0 0 18 19" fill="none">
                            <G clip-path="url(#clip0_4065_410)">
                            <Path d="M9 5.34609C11.8425 5.34609 14.3775 6.94359 15.615 9.47109C15.1725 10.3861 14.55 11.1736 13.8075 11.8111L14.865 12.8686C15.9075 11.9461 16.7325 10.7911 17.25 9.47109C15.9525 6.17859 12.75 3.84609 9 3.84609C8.0475 3.84609 7.1325 3.99609 6.27 4.27359L7.5075 5.51109C7.995 5.41359 8.49 5.34609 9 5.34609ZM8.1975 6.20109L9.75 7.75359C10.1775 7.94109 10.5225 8.28609 10.71 8.71359L12.2625 10.2661C12.3225 10.0111 12.3675 9.74109 12.3675 9.46359C12.375 7.60359 10.86 6.09609 9 6.09609C8.7225 6.09609 8.46 6.13359 8.1975 6.20109ZM1.5075 3.74859L3.5175 5.75859C2.295 6.71859 1.3275 7.99359 0.75 9.47109C2.0475 12.7636 5.25 15.0961 9 15.0961C10.14 15.0961 11.235 14.8786 12.24 14.4811L14.805 17.0461L15.8625 15.9886L2.565 2.68359L1.5075 3.74859ZM7.1325 9.37359L9.09 11.3311C9.06 11.3386 9.03 11.3461 9 11.3461C7.965 11.3461 7.125 10.5061 7.125 9.47109C7.125 9.43359 7.1325 9.41109 7.1325 9.37359ZM4.5825 6.82359L5.895 8.13609C5.7225 8.54859 5.625 8.99859 5.625 9.47109C5.625 11.3311 7.14 12.8461 9 12.8461C9.4725 12.8461 9.9225 12.7486 10.3275 12.5761L11.0625 13.3111C10.4025 13.4911 9.7125 13.5961 9 13.5961C6.1575 13.5961 3.6225 11.9986 2.385 9.47109C2.91 8.39859 3.675 7.51359 4.5825 6.82359Z" fill="#E8EAED"/>
                            </G>
                            <Defs>
                            <ClipPath id="clip0_4065_410">
                            </ClipPath>
                            </Defs>
                            </Svg>
                        )}
                    </TouchableOpacity>
                )}
            </View> 
        </View>
    );
});

export default Input;