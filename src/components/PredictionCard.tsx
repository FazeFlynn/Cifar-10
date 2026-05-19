import React from "react";
import { Text, View } from "react-native";
import { PredictionResult, CIFAR10_CLASSES } from "../utils/modelInference";

interface Props {
    prediction: PredictionResult;
}

function ProbabilityBar({
    label,
    probability,
    isMax,
}: {
    label: string;
    probability: number;
    isMax: boolean;
}) {
    const pct = Math.max(probability * 100, 2); // Min 2% for visibility
    const displayPct = (probability * 100).toFixed(1);

    return (
        <View className="flex-row items-center mb-1.5">
            <Text
                className={`w-20 text-sm ${isMax ? "text-primary font-bold" : "text-accent/60"
                    }`}
                numberOfLines={1}
            >
                {label}
            </Text>
            <View className="flex-1 h-5 rounded-full bg-background mx-2">
                <View
                    className={`h-5 rounded-full ${isMax ? "bg-primary" : "bg-accent/30"
                        }`}
                    style={{ width: `${pct}%` }}
                />
            </View>
            <Text
                className={`w-14 text-right text-xs ${isMax ? "text-white font-bold" : "text-accent/50"
                    }`}
            >
                {displayPct}%
            </Text>
        </View>
    );
}

export default function PredictionCard({ prediction }: Props) {
    const { className, confidence, allProbabilities, classIndex } = prediction;

    return (
        <View className="rounded-3xl bg-surface/80 p-6 border border-accent/20">
            {/* Main prediction */}
            <View className="items-center mb-6">
                <Text className="text-accent text-sm font-medium tracking-widest uppercase mb-2">
                    Predicted Class
                </Text>
                <View className="w-28 h-28 rounded-full bg-primary/20 border-2 border-primary items-center justify-center">
                    <Text className="text-white text-2xl font-bold text-center px-2">
                        {className}
                    </Text>
                </View>
                <Text className="text-accent/80 text-base mt-3">
                    Confidence:{" "}
                    <Text className="text-white font-bold">
                        {(confidence * 100).toFixed(1)}%
                    </Text>
                </Text>
            </View>

            {/* All probabilities */}
            <Text className="text-accent/60 text-xs font-medium tracking-wider uppercase mb-1">
                All Probabilities
            </Text>
            <View className="mt-2">
                {CIFAR10_CLASSES.map((cls, i) => (
                    <ProbabilityBar
                        key={cls}
                        label={cls}
                        probability={allProbabilities[i]}
                        isMax={i === classIndex}
                    />
                ))}
            </View>
        </View>
    );
}
