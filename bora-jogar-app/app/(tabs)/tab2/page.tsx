import Botao from "@/components/botao";
import Input from "@/components/input";
import PopUpTermos from "@/components/cadastro/popUpTermos";
import Voltar from "@/components/voltar";
import { useAuth } from "@/context/authContext";
import api from "@/services/axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { Formik } from "formik";
import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, View, Text, TextInput, TouchableOpacity } from "react-native";
import * as Yup from "yup";
import Header from "@/components/header";
import { SafeAreaView } from "react-native-safe-area-context";
import { SlidersHorizontal } from "lucide-react-native";
import SearchInput from "@/components/searchInput";
import CardTime from "@/components/cardTime";

interface Anexo {
  id: number;
  public_url?: string | null;
}

interface Time{
    ID_time: number;
    nomeTime: string;
    anexo?: Anexo | null;
    localizacao: string;
    categoria: string;
    jogadores: string

}

export default function Buscar() {
    const [favorito, setFavorito] = useState(false);

    function handleToggleFavorito() {
        setFavorito((prev) => !prev);
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#333333" }} edges={["top"]}>
            <KeyboardAvoidingView
                    style={{ flex: 1, backgroundColor: '#333333' }}
            >
                <Header
                    titulo="Buscar Times"
                    botaoDireita={
                        <TouchableOpacity>
                            <SlidersHorizontal size={24} color="#25C552" />
                        </TouchableOpacity>
                    }
                />
                <SearchInput />
                <CardTime 
                    nomeTime = "Flu"
                    favorito={favorito}
                    onPressFavorito={handleToggleFavorito}
                />

                
                
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}