import React from "react";
import { Image, Text, View } from "react-native";

interface Props {
    base64: string;
    label?: string;
}

export default function PreviewImage({
    base64,
    label = "Processed Input (32×32)",
}: Props) {
    return (
        <View className="items-center gap-2">
            <Text className="text-accent/60 text-xs font-medium tracking-wider uppercase">
                {label}
            </Text>
            <View className="rounded-2xl border border-accent/20 overflow-hidden bg-black p-2">
                <Image
                    source={{ uri: `data:image/bmp;base64,${base64}` }}
                    className="w-28 h-28"
                    resizeMode="contain"
                />
            </View>
        </View>
    );
}
