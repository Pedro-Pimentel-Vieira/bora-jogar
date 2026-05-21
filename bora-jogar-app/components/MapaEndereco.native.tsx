import React, { useEffect, useMemo, useRef } from "react";
import { View } from "react-native";
import MapView, { Circle, Marker } from "react-native-maps";

export default function MapaEndereco({
  latitude,
  longitude,
  raioKm,
}: {
  latitude: number;
  longitude: number;
  raioKm: number;
}) {
  const mapRef = useRef<MapView | null>(null);
  const raioMetros = raioKm * 1000;

  const circleBounds = useMemo(() => {
    const latitudeOffset = raioMetros / 111320;
    const longitudeOffset =
      raioMetros / (111320 * Math.max(Math.cos((latitude * Math.PI) / 180), 0.2));

    return [
      {
        latitude: latitude + latitudeOffset,
        longitude: longitude + longitudeOffset,
      },
      {
        latitude: latitude - latitudeOffset,
        longitude: longitude - longitudeOffset,
      },
    ];
  }, [latitude, longitude, raioMetros]);

  useEffect(() => {
    mapRef.current?.fitToCoordinates(circleBounds, {
      edgePadding: {
        top: 32,
        right: 32,
        bottom: 32,
        left: 32,
      },
      animated: true,
    });
  }, [circleBounds]);

  return (
    <View className="mt-6 h-[220px] overflow-hidden rounded-2xl border border-[#4A4A4A] bg-[#2D2D2D]">
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        initialRegion={{
          latitude,
          longitude,
          latitudeDelta: 0.03,
          longitudeDelta: 0.03,
        }}
        scrollEnabled={true}
        zoomEnabled={true}
        rotateEnabled={true}
        pitchEnabled={false}
        onMapReady={() => {
          mapRef.current?.fitToCoordinates(circleBounds, {
            edgePadding: {
              top: 32,
              right: 32,
              bottom: 32,
              left: 32,
            },
            animated: false,
          });
        }}
      >
        <Marker coordinate={{ latitude, longitude }} />
        <Circle
          center={{ latitude, longitude }}
          radius={raioMetros}
          fillColor="rgba(37,197,82,0.18)"
          strokeColor="rgba(37,197,82,0.6)"
          strokeWidth={2}
        />
      </MapView>
    </View>
  );
}
