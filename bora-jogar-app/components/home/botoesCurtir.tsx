import React from "react";
import Svg, { ClipPath, Defs, G, Path, Rect } from "react-native-svg";

export function Dislike() {
    return (
        <Svg width="45" height="44" viewBox="0 0 45 44" fill="none">
            <Rect x="0.5" width="44" height="44" rx="22" fill="#FF4B4B"/>
            <G clip-path="url(#clip0_99_747)">
            <Rect width="24" height="24" transform="translate(10.5 10)" fill="#FF4B4B"/>
            <Path d="M29.5 16.41L28.09 15L22.5 20.59L16.91 15L15.5 16.41L21.09 22L15.5 27.59L16.91 29L22.5 23.41L28.09 29L29.5 27.59L23.91 22L29.5 16.41Z" fill="#E8EAED"/>
            </G>
            <Defs>
            <ClipPath id="clip0_99_747">
            <Rect width="24" height="24" fill="white" transform="translate(10.5 10)"/>
            </ClipPath>
            </Defs>
        </Svg>

    )
}

export function Like() {
    return (
        <Svg width="45" height="44" viewBox="0 0 45 44" fill="none">
            <Rect x="0.5" width="44" height="44" rx="22" fill="#25C552"/>
            <G clip-path="url(#clip0_99_749)">
            <Path d="M27 13C25.26 13 23.59 13.81 22.5 15.09C21.41 13.81 19.74 13 18 13C14.92 13 12.5 15.42 12.5 18.5C12.5 22.28 15.9 25.36 21.05 30.04L22.5 31.35L23.95 30.03C29.1 25.36 32.5 22.28 32.5 18.5C32.5 15.42 30.08 13 27 13ZM22.6 28.55L22.5 28.65L22.4 28.55C17.64 24.24 14.5 21.39 14.5 18.5C14.5 16.5 16 15 18 15C19.54 15 21.04 15.99 21.57 17.36H23.44C23.96 15.99 25.46 15 27 15C29 15 30.5 16.5 30.5 18.5C30.5 21.39 27.36 24.24 22.6 28.55Z" fill="#E8EAED"/>
            </G>
            <Defs>
            <ClipPath id="clip0_99_749">
            <Rect width="24" height="24" fill="white" transform="translate(10.5 10)"/>
            </ClipPath>
            </Defs>
        </Svg>

    )
}