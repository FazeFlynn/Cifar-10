import "../global.css";
import { useEffect, useState, useCallback } from "react";
import { View, StyleSheet } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import AnimatedSplash from "../src/components/AnimatedSplash";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
    const [splashDone, setSplashDone] = useState(false);

    const onLayoutRootView = useCallback(async () => {
        await SplashScreen.hideAsync();
    }, []);

    return (
        <View style={styles.root} onLayout={onLayoutRootView}>
            <Stack
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: "#0F0E1A" },
                    animation: "slide_from_right",
                }}
            />
            <StatusBar style="light" />
            {!splashDone && (
                <AnimatedSplash onFinish={() => setSplashDone(true)} />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: "#0F0E1A",
    },
});
