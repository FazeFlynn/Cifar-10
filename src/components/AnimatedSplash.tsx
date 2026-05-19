import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface Props {
    onFinish: () => void;
}

export default function AnimatedSplash({ onFinish }: Props) {
    const iconScale = useRef(new Animated.Value(0.3)).current;
    const iconOpacity = useRef(new Animated.Value(0)).current;
    const titleOpacity = useRef(new Animated.Value(0)).current;
    const titleTranslateY = useRef(new Animated.Value(20)).current;
    const subtitleOpacity = useRef(new Animated.Value(0)).current;
    const overallOpacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.sequence([
            // 1. Icon pops in
            Animated.parallel([
                Animated.spring(iconScale, {
                    toValue: 1,
                    tension: 60,
                    friction: 7,
                    useNativeDriver: true,
                }),
                Animated.timing(iconOpacity, {
                    toValue: 1,
                    duration: 400,
                    useNativeDriver: true,
                }),
            ]),
            // 2. Title slides up
            Animated.parallel([
                Animated.timing(titleOpacity, {
                    toValue: 1,
                    duration: 350,
                    useNativeDriver: true,
                }),
                Animated.timing(titleTranslateY, {
                    toValue: 0,
                    duration: 350,
                    useNativeDriver: true,
                }),
            ]),
            // 3. Subtitle fades in
            Animated.timing(subtitleOpacity, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
            // 4. Hold
            Animated.delay(600),
            // 5. Fade out
            Animated.timing(overallOpacity, {
                toValue: 0,
                duration: 400,
                useNativeDriver: true,
            }),
        ]).start(() => onFinish());
    }, []);

    return (
        <Animated.View style={[styles.container, { opacity: overallOpacity }]}>
            {/* Glow ring */}
            <View style={styles.glowRing} />

            {/* Icon */}
            <Animated.View
                style={[
                    styles.iconContainer,
                    {
                        opacity: iconOpacity,
                        transform: [{ scale: iconScale }],
                    },
                ]}
            >
                <Ionicons name="image-outline" size={72} color="#6C63FF" />
            </Animated.View>

            {/* Title */}
            <Animated.View
                style={{
                    opacity: titleOpacity,
                    transform: [{ translateY: titleTranslateY }],
                    marginTop: 32,
                    alignItems: "center",
                }}
            >
                <Text style={styles.titleWhite}>CIFAR-10</Text>
                <Text style={styles.titlePurple}>Classifier</Text>
            </Animated.View>

            {/* Subtitle */}
            <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
                AI-powered image classification
            </Animated.Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 10,
        backgroundColor: "#0F0E1A",
        justifyContent: "center",
        alignItems: "center",
    },
    glowRing: {
        position: "absolute",
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: "rgba(108, 99, 255, 0.08)",
    },
    iconContainer: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: "#1A1832",
        borderWidth: 1,
        borderColor: "rgba(162, 155, 254, 0.15)",
        justifyContent: "center",
        alignItems: "center",
    },
    titleWhite: {
        color: "#FFFFFF",
        fontSize: 36,
        fontWeight: "bold",
        letterSpacing: -0.5,
    },
    titlePurple: {
        color: "#6C63FF",
        fontSize: 36,
        fontWeight: "bold",
        letterSpacing: -0.5,
        marginTop: -4,
    },
    subtitle: {
        color: "rgba(162, 155, 254, 0.5)",
        fontSize: 14,
        marginTop: 12,
    },
});
