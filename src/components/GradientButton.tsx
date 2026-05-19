import React from "react";
import { Pressable, Text, View, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

interface Props {
    title: string;
    onPress: () => void;
    disabled?: boolean;
    loading?: boolean;
    icon?: React.ReactNode;
}

export default function GradientButton({
    title,
    onPress,
    disabled = false,
    loading = false,
    icon,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled || loading}
            style={({ pressed }) => ({
                opacity: pressed ? 0.85 : disabled ? 0.5 : 1,
                transform: [{ scale: pressed ? 0.97 : 1 }],
                width: "100%",
            })}
        >
            <LinearGradient
                colors={["#6C63FF", "#A29BFE"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                className="rounded-2xl px-8 py-5 overflow-hidden"
            >
                <View className="flex-row items-center justify-center gap-3">
                    {loading ? (
                        <ActivityIndicator color="white" size="small" />
                    ) : (
                        <>
                            {icon}
                            <Text className="text-white text-lg font-bold tracking-wide">
                                {title}
                            </Text>
                        </>
                    )}
                </View>
            </LinearGradient>
        </Pressable>
    );
}
