import React from "react";
import Svg, { ClipPath, Defs, Path, Rect, G } from "react-native-svg";
import { useTheme } from "@/context/themeContext";

export default function Filtro() {
    const { brandColor } = useTheme();

    return (
        <Svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <G clip-path="url(#clip0_547_6508)">
            <Path d="M3 17V19H9V17H3ZM3 5V7H13V5H3ZM13 21V19H21V17H13V15H11V21H13ZM7 9V11H3V13H7V15H9V9H7ZM21 13V11H11V13H21ZM15 9H17V7H21V5H17V3H15V9Z" fill={brandColor}/>
            </G>
            <Defs>
            <ClipPath id="clip0_547_6508">
            <Rect width="24" height="24" fill="white"/>
            </ClipPath>
            </Defs>
        </Svg>
    )
}
