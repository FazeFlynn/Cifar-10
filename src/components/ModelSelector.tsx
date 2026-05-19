import React from "react";
import { Pressable, Text, View } from "react-native";
import { ModelId, MODEL_REGISTRY, ModelInfo } from "../utils/modelInference";

interface Props {
    selectedModel: ModelId;
    onSelect: (id: ModelId) => void;
    disabled?: boolean;
}

function ModelOption({
    model,
    selected,
    onSelect,
    disabled,
}: {
    model: ModelInfo;
    selected: boolean;
    onSelect: () => void;
    disabled?: boolean;
}) {
    return (
        <Pressable
            onPress={onSelect}
            disabled={disabled}
            style={({ pressed }) => ({
                opacity: pressed ? 0.85 : disabled ? 0.5 : 1,
                transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
            className={`px-4 py-3 rounded-2xl border flex-row items-center ${selected
                    ? "bg-primary/15 border-primary/40"
                    : "bg-surface border-accent/10"
                }`}
        >
            {/* Radio circle */}
            <View
                className={`w-5 h-5 rounded-full border-2 items-center justify-center ${selected ? "border-primary" : "border-accent/30"
                    }`}
            >
                {selected && (
                    <View className="w-2.5 h-2.5 rounded-full bg-primary" />
                )}
            </View>

            {/* Model info */}
            <View className="flex-1 ml-3">
                <View className="flex-row items-center gap-2">
                    <Text
                        className={`text-sm font-semibold ${selected ? "text-white" : "text-accent/70"
                            }`}
                    >
                        {model.label}
                    </Text>
                    {model.best && (
                        <View className="bg-primary/20 px-2 py-0.5 rounded-full">
                            <Text className="text-primary text-[10px] font-bold">
                                BEST
                            </Text>
                        </View>
                    )}
                </View>
                <Text className="text-accent/40 text-xs mt-0.5">
                    {model.description}
                </Text>
            </View>

            {/* Accuracy */}
            <Text
                className={`text-xs font-medium ${selected ? "text-primary" : "text-accent/40"
                    }`}
            >
                {model.accuracy}
            </Text>
        </Pressable>
    );
}

export default function ModelSelector({
    selectedModel,
    onSelect,
    disabled,
}: Props) {
    return (
        <View className="w-full gap-2">
            <Text className="text-accent/50 text-xs font-medium tracking-wider uppercase ml-1">
                Model
            </Text>
            {MODEL_REGISTRY.map((model) => (
                <ModelOption
                    key={model.id}
                    model={model}
                    selected={selectedModel === model.id}
                    onSelect={() => onSelect(model.id)}
                    disabled={disabled}
                />
            ))}
        </View>
    );
}
