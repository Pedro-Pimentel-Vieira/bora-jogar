import React, { forwardRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";

interface InputProps extends TextInputProps {
  label: string;
  secure?: boolean;
  semMargem?: boolean;
}

const Input = forwardRef<TextInput, InputProps>(
  ({ label, secure = false, semMargem, ...rest }, ref) => {
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    const togglePasswordVisibility = () => {
      setIsPasswordVisible((prev) => !prev);
    };

    return (
      <View className="w-full">
        <Text className="text-sm font-extralight text-color-body mb-1 font-urbanist">
          {label}
        </Text>

        <View
            className={`flex-row items-center rounded-lg overflow-hidden ${
                semMargem ? "" : "mt-2"
            }`}
            style={{
                borderWidth: 2,
                borderColor: isFocused ? "#25C552" : "#4F4F4F",
            }}
        >
        <TextInput
            ref={ref}
            className="flex-1 border-0 px-4 py-3 text-color-body outline-none"
            secureTextEntry={secure && !isPasswordVisible}
            placeholderTextColor="#EDEDED"
            cursorColor="#25C552"
            underlineColorAndroid="transparent"
            blurOnSubmit={false}
            {...rest}
            onFocus={(e) => {
              setIsFocused(true);
              rest.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              rest.onBlur?.(e);
            }}
          />

          {secure && (
            <TouchableOpacity
              onPress={() => setIsPasswordVisible((prev) => !prev)}
              className="absolute right-4 top-1/2"
              style={{ transform: [{ translateY: -10 }] }}
            >
              {isPasswordVisible ? (
                <EyeOff size={20} color="#25C552" />
              ) : (
                <Eye size={20} color="#25C552" />
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }
);

export default Input;
