import React from "react";
import { ActivityIndicator, Text, View } from "react-native";

interface Props {
    modelReady: boolean;
}

export default function StatusBadge({ modelReady }: Props) {
    if (modelReady) {
        return (
            <View className="flex-row items-center gap-2 rounded-full px-4 py-2 bg-green-900/30">
                <View className="w-2 h-2 rounded-full bg-green-400" />
                <Text className="text-green-400 text-xs font-medium">
                    Model Ready
                </Text>
            </View>
        );
    }

    return (
        <View className="flex-row items-center gap-2 rounded-full px-4 py-2 bg-yellow-900/30">
            <ActivityIndicator size="small" color="#facc15" />
            <Text className="text-yellow-400 text-xs font-medium">
                Loading Model...
            </Text>
        </View>
    );
}
