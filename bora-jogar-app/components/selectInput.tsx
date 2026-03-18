import React, { useState } from "react";
import { View, Text } from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import { Entypo } from "@expo/vector-icons";

type Option = {
  label: string;
  value: string;
};

interface SelectInputProps {
  label: string;
  data: Option[];
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  semMargem?: boolean;
}

export default function SelectInput({
  label,
  data,
  value,
  onChange,
  placeholder = "Selecione uma opção",
  semMargem = false,
}: SelectInputProps) {
  const [isFocus, setIsFocus] = useState(false);

  return (
    <View className="w-full">
      <Text className="text-sm font-extralight text-color-body mb-1 font-urbanist">
        {label}
      </Text>

      <View
        className={`flex-row items-center border-2 border-gray-1 rounded-lg px-4 ${
          semMargem ? "" : "mt-2"
        }`}
      >
        <Dropdown
          style={{
            flex: 1,
            height: 46,
            backgroundColor: "transparent",
          }}
          containerStyle={{
            width: "84%",
            backgroundColor: "#333333",
            borderRadius: 8,
            borderWidth: 2,
            borderColor: "#4F4F4F",
            overflow: "hidden",
            left: 30,
            right: 0,
        }}
        itemContainerStyle={{
            backgroundColor: "#333333",
            borderBottomWidth: 2,
            borderBottomColor: "#4F4F4F",
        }}
          placeholderStyle={{
            color: "#EDEDED",
            fontSize: 16,
          }}
          selectedTextStyle={{
            color: "#EDEDED",
            fontSize: 16,
          }}
          itemTextStyle={{
            color: "#EDEDED",
            fontSize: 16,
          }}
          activeColor="#3F3F3F"
          data={data}
          maxHeight={240}
          labelField="label"
          valueField="value"
          placeholder={placeholder}
          value={value}
          onFocus={() => setIsFocus(true)}
          onBlur={() => setIsFocus(false)}
          onChange={(item) => {
            onChange(item.value);
            setIsFocus(false);
          }}
          renderRightIcon={() => (
            <Entypo
              name={isFocus ? "chevron-up" : "chevron-down"}
              size={20}
              color="#EDEDED"
            />
          )}
        />
      </View>
    </View>
  );
}