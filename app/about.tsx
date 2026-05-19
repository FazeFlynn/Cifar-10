import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Linking,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

// ─── Remote Config ────────────────────────────────────────────────────────────
// Point this to the RAW GitHub URL of your JSON file, e.g.:
// https://raw.githubusercontent.com/<user>/<repo>/main/about.json
const ABOUT_DATA_URL = "https://raw.githubusercontent.com/FazeFlynn/about_me/refs/heads/main/about.json";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CreatorData {
    name: string;
    title: string;
    bio: string;
    experience: { role: string; company: string; duration: string }[];
    socials: { platform: string; icon: string; url: string }[];
    email?: string;
    website: string;
    resume: string;
    disclaimer?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AboutScreen() {
    const router = useRouter();
    const [data, setData] = useState<CreatorData | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetch(ABOUT_DATA_URL)
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then(setData)
            .catch((err) => setError(err?.message ?? "Failed to load data"));
    }, []);

    return (
        <SafeAreaView className="flex-1 bg-background">
            <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingBottom: 48 }}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View className="px-6 pt-6 pb-4 flex-row items-center gap-4">
                    <Pressable
                        onPress={() => router.back()}
                        className="w-10 h-10 rounded-full bg-surface border border-accent/10 items-center justify-center"
                    >
                        <Ionicons name="arrow-back" size={20} color="#A29BFE" />
                    </Pressable>
                    <Text className="text-white text-2xl font-bold tracking-tight">
                        About
                    </Text>
                </View>

                {/* Loading */}
                {!data && !error && (
                    <View className="items-center py-20 gap-4">
                        <ActivityIndicator size="large" color="#6C63FF" />
                        <Text className="text-accent/50 text-sm">Loading profile…</Text>
                    </View>
                )}

                {/* Error */}
                {error && (
                    <View className="px-6 items-center py-16 gap-4">
                        <View className="w-16 h-16 rounded-full bg-red-900/30 items-center justify-center">
                            <Ionicons name="cloud-offline-outline" size={32} color="#ef4444" />
                        </View>
                        <Text className="text-white text-base font-semibold">
                            Couldn't load profile
                        </Text>
                        <Text className="text-red-400/80 text-sm text-center max-w-[260px]">
                            {error}
                        </Text>
                    </View>
                )}

                {/* Content */}
                {data && (
                    <View className="px-6 gap-6">
                        {/* Disclaimer */}
                        <View className="rounded-2xl bg-green-900/20 border border-green-500/30 px-4 py-3">
                            <View className="flex-row items-start gap-3">
                                <Ionicons
                                    name="warning-outline"
                                    size={20}
                                    color="#44b36d"
                                    style={{ marginTop: 2 }}
                                />
                                <View className="flex-1">
                                    <Text className="text-green-400 text-sm font-semibold mb-1">
                                        Project For Portfolio & Interview Use Only
                                    </Text>
                                    <Text className="text-green-400/70 text-xs leading-5">
                                        {data.disclaimer ??
                                            "This application is a demonstration project built for portfolio and interview purposes only. It is not intended for commercial use, redistribution, or resale."}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* Profile Card */}
                        <View className="rounded-3xl bg-surface/80 border border-accent/20 p-6 items-center gap-4">
                            <View className="w-24 h-24 rounded-full bg-primary/20 border-2 border-primary items-center justify-center">
                                <Ionicons name="person" size={40} color="#6C63FF" />
                            </View>
                            <View className="items-center gap-1">
                                <Text className="text-white text-2xl font-bold">
                                    {data.name}
                                </Text>
                                <Text className="text-primary text-sm font-medium">
                                    {data.title}
                                </Text>
                            </View>
                            <Text className="text-accent/50 text-sm text-center leading-5">
                                {data.bio}
                            </Text>
                        </View>

                        {/* Experience */}
                        {data.experience?.length > 0 && (
                            <View className="gap-3">
                                <SectionHeader title="Experience" />
                                {data.experience.map((exp, i) => (
                                    <View
                                        key={i}
                                        className="rounded-2xl bg-surface/80 border border-accent/10 px-4 py-3"
                                    >
                                        <Text className="text-white text-sm font-semibold">
                                            {exp.role}
                                        </Text>
                                        <Text className="text-accent/60 text-xs mt-0.5">
                                            {exp.company}
                                        </Text>
                                        <Text className="text-accent/40 text-xs mt-0.5">
                                            {exp.duration}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* Social Links */}
                        {data.socials?.length > 0 && (
                            <View className="gap-3">
                                <SectionHeader title="Connect" />
                                <View className="flex-row flex-wrap gap-3">
                                    {data.socials.map((social) => (
                                        <Pressable
                                            key={social.platform}
                                            onPress={() => Linking.openURL(social.url)}
                                            className="flex-row items-center gap-2 rounded-full bg-surface border border-accent/10 px-4 py-2.5"
                                            style={({ pressed }) => ({
                                                opacity: pressed ? 0.7 : 1,
                                            })}
                                        >
                                            <Ionicons
                                                name={social.icon as any}
                                                size={18}
                                                color="#A29BFE"
                                            />
                                            <Text className="text-accent/80 text-sm font-medium">
                                                {social.platform}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </View>
                            </View>
                        )}

                        {/* Website, Email & Resume */}
                        <View className="gap-3">
                            <SectionHeader title="Links" />
                            {data.email && (
                                <LinkRow
                                    icon="mail-outline"
                                    label="Email"
                                    url={`mailto:${data.email}`}
                                    subtitle={data.email}
                                />
                            )}
                            {data.website && (
                                <LinkRow
                                    icon="globe-outline"
                                    label="Website"
                                    url={data.website}
                                />
                            )}
                            {data.resume && (
                                <LinkRow
                                    icon="document-text-outline"
                                    label="Resume / CV"
                                    url={data.resume}
                                />
                            )}
                        </View>

                        {/* Footer */}
                        <View className="items-center mt-4">
                            <Text className="text-accent/30 text-xs">
                                Built with React Native & TensorFlow Lite
                            </Text>
                        </View>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
    return (
        <Text className="text-accent/50 text-xs font-medium tracking-wider uppercase ml-1">
            {title}
        </Text>
    );
}

function LinkRow({
    icon,
    label,
    url,
    subtitle,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    url: string;
    subtitle?: string;
}) {
    return (
        <Pressable
            onPress={() => Linking.openURL(url)}
            className="flex-row items-center rounded-2xl bg-surface/80 border border-accent/10 px-4 py-4"
            style={({ pressed }) => ({
                opacity: pressed ? 0.7 : 1,
            })}
        >
            <View className="w-10 h-10 rounded-full bg-primary/15 items-center justify-center">
                <Ionicons name={icon} size={20} color="#6C63FF" />
            </View>
            <View className="flex-1 ml-3">
                <Text className="text-white text-sm font-semibold">{label}</Text>
                <Text className="text-accent/40 text-xs mt-0.5" numberOfLines={1}>
                    {subtitle ?? url}
                </Text>
            </View>
            <Ionicons name="open-outline" size={18} color="#A29BFE" />
        </Pressable>
    );
}
