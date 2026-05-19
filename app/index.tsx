import React, { useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import GradientButton from "../src/components/GradientButton";
import ModelSelector from "../src/components/ModelSelector";
import PredictionCard from "../src/components/PredictionCard";
import PreviewImage from "../src/components/PreviewImage";
import StatusBadge from "../src/components/StatusBadge";
import { useImageClassification } from "../src/hooks/useImageClassification";

export default function MainScreen() {
    const router = useRouter();
    const {
        state,
        modelReady,
        selectedModel,
        setSelectedModel,
        processImage,
        reset,
    } = useImageClassification();

    const [capturedUri, setCapturedUri] = useState<string | null>(null);

    const handleCamera = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert(
                "Permission Required",
                "Camera access is needed to capture images for classification."
            );
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            const uri = result.assets[0].uri;
            setCapturedUri(uri);
            await processImage(uri);
        }
    };

    const handleGallery = async () => {
        const permission =
            await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
            Alert.alert(
                "Permission Required",
                "Photo library access is needed to pick images for classification."
            );
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            const uri = result.assets[0].uri;
            setCapturedUri(uri);
            await processImage(uri);
        }
    };

    const handleReset = () => {
        setCapturedUri(null);
        reset();
    };

    return (
        <SafeAreaView className="flex-1 bg-background">
            <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingBottom: 40 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View className="px-6 pt-6 pb-4">
                    <View className="flex-row items-center justify-between">
                        <View>
                            <Text className="text-white text-3xl font-bold tracking-tight">
                                CIFAR-10
                            </Text>
                            <Text className="text-primary text-3xl font-bold tracking-tight -mt-1">
                                Classifier
                            </Text>
                        </View>
                        <View className="flex-row items-center gap-3">
                            <StatusBadge modelReady={modelReady} />
                            <Pressable
                                onPress={() => router.push("/about")}
                                className="w-10 h-10 rounded-full bg-surface border border-accent/10 items-center justify-center"
                                style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
                            >
                                <Ionicons name="person-circle-outline" size={22} color="#A29BFE" />
                            </Pressable>
                        </View>
                    </View>
                    <Text className="text-accent/50 text-sm mt-2">
                        Capture an image and let AI classify it
                    </Text>
                </View>

                {/* Divider */}
                <View className="mx-6 h-px bg-accent/10 my-2" />

                {/* Content */}
                <View className="px-6 mt-6 gap-6">
                    {state.status === "idle" && (
                        <IdleContent
                            modelReady={modelReady}
                            selectedModel={selectedModel}
                            onSelectModel={setSelectedModel}
                            onCamera={handleCamera}
                            onGallery={handleGallery}
                        />
                    )}

                    {state.status === "processing" && (
                        <ProcessingContent capturedUri={capturedUri} />
                    )}

                    {state.status === "success" && (
                        <SuccessContent
                            prediction={state.prediction}
                            previewBase64={state.previewBase64}
                            capturedUri={capturedUri}
                            onReset={handleReset}
                        />
                    )}

                    {state.status === "error" && (
                        <ErrorContent
                            message={state.message}
                            onRetry={handleReset}
                        />
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

// ─── Idle State ───────────────────────────────────────────────────────────────

function IdleContent({
    modelReady,
    selectedModel,
    onSelectModel,
    onCamera,
    onGallery,
}: {
    modelReady: boolean;
    selectedModel: string;
    onSelectModel: (id: any) => void;
    onCamera: () => void;
    onGallery: () => void;
}) {
    return (
        <View className="items-center py-12 gap-8">
            {/* Illustration */}
            <View className="w-40 h-40 rounded-full bg-surface border border-accent/10 items-center justify-center">
                <Ionicons name="image-outline" size={64} color="#6C63FF" />
            </View>

            {/* Text */}
            <View className="items-center gap-2">
                <Text className="text-white text-xl font-semibold">
                    Ready to Scan
                </Text>
                <Text className="text-accent/40 text-sm text-center max-w-[260px]">
                    Take a photo of any object for instant classification
                </Text>
            </View>

            {/* Model Selector */}
            <ModelSelector
                selectedModel={selectedModel as any}
                onSelect={onSelectModel}
                disabled={!modelReady}
            />

            {/* Buttons */}
            <View className="w-full gap-3">
                <GradientButton
                    title="Open Camera"
                    onPress={onCamera}
                    disabled={!modelReady}
                    icon={
                        <Ionicons name="camera-outline" size={22} color="white" />
                    }
                />
                <GradientButton
                    title="Pick from Gallery"
                    onPress={onGallery}
                    disabled={!modelReady}
                    icon={
                        <Ionicons name="images-outline" size={22} color="white" />
                    }
                />
            </View>
        </View>
    );
}

// ─── Processing State ─────────────────────────────────────────────────────────

function ProcessingContent({ capturedUri }: { capturedUri: string | null }) {
    return (
        <View className="items-center py-16 gap-6">
            {capturedUri && (
                <View className="rounded-2xl border border-accent/20 overflow-hidden">
                    <Image
                        source={{ uri: capturedUri }}
                        className="w-48 h-48"
                        resizeMode="cover"
                    />
                </View>
            )}
            <View className="items-center gap-2">
                <View className="w-12 h-12 rounded-full bg-primary/20 items-center justify-center">
                    <Ionicons
                        name="hourglass-outline"
                        size={24}
                        color="#6C63FF"
                    />
                </View>
                <Text className="text-white text-lg font-semibold">
                    Analyzing...
                </Text>
                <Text className="text-accent/40 text-sm">
                    Preprocessing & running inference
                </Text>
            </View>
        </View>
    );
}

// ─── Success State ────────────────────────────────────────────────────────────

function SuccessContent({
    prediction,
    previewBase64,
    capturedUri,
    onReset,
}: {
    prediction: any;
    previewBase64: string;
    capturedUri: string | null;
    onReset: () => void;
}) {
    return (
        <View className="gap-6">
            {/* Image comparison */}
            <View className="flex-row justify-center gap-6">
                {capturedUri && (
                    <View className="items-center gap-2">
                        <Text className="text-accent/60 text-xs font-medium tracking-wider uppercase">
                            Original
                        </Text>
                        <View className="rounded-2xl border border-accent/20 overflow-hidden">
                            <Image
                                source={{ uri: capturedUri }}
                                className="w-28 h-28"
                                resizeMode="cover"
                            />
                        </View>
                    </View>
                )}
                <PreviewImage base64={previewBase64} />
            </View>

            <PredictionCard prediction={prediction} />

            <GradientButton
                title="Classify Another"
                onPress={onReset}
                icon={
                    <Ionicons
                        name="refresh-outline"
                        size={20}
                        color="white"
                    />
                }
            />
        </View>
    );
}

// ─── Error State ──────────────────────────────────────────────────────────────

function ErrorContent({
    message,
    onRetry,
}: {
    message: string;
    onRetry: () => void;
}) {
    return (
        <View className="items-center py-12 gap-6">
            <View className="w-20 h-20 rounded-full bg-red-900/30 items-center justify-center">
                <Ionicons
                    name="alert-circle-outline"
                    size={40}
                    color="#ef4444"
                />
            </View>
            <View className="items-center gap-2">
                <Text className="text-white text-lg font-semibold">
                    Something went wrong
                </Text>
                <Text className="text-red-400/80 text-sm text-center max-w-[280px]">
                    {message}
                </Text>
            </View>
            <GradientButton title="Try Again" onPress={onRetry} />
        </View>
    );
}
