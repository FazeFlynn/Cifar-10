import { useState, useRef, useCallback } from "react";
import {
    ModelId,
    PredictionResult,
    preloadModel,
    runInference,
} from "../utils/modelInference";
import { preprocessImage } from "../utils/imagePreprocessing";

// ─── State Machine ────────────────────────────────────────────────────────────

export type ClassificationState =
    | { status: "idle" }
    | { status: "processing" }
    | { status: "success"; prediction: PredictionResult; previewBase64: string }
    | { status: "error"; message: string };

export interface UseImageClassification {
    state: ClassificationState;
    modelReady: boolean;
    selectedModel: ModelId;
    setSelectedModel: (id: ModelId) => void;
    processImage: (imageUri: string) => Promise<void>;
    reset: () => void;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useImageClassification(): UseImageClassification {
    const [state, setState] = useState<ClassificationState>({ status: "idle" });
    const [modelReady, setModelReady] = useState(false);
    const [selectedModel, setSelectedModelState] = useState<ModelId>("basic_cnn");
    const selectedModelRef = useRef<ModelId>("basic_cnn");

    // Load model on mount
    const hasLoadedRef = useRef(false);
    if (!hasLoadedRef.current) {
        hasLoadedRef.current = true;
        preloadModel("basic_cnn")
            .then(() => setModelReady(true))
            .catch((err) =>
                console.warn("Failed to preload model:", err?.message ?? err)
            );
    }

    const setSelectedModel = useCallback(async (id: ModelId) => {
        selectedModelRef.current = id;
        setSelectedModelState(id);
        setModelReady(false);
        try {
            await preloadModel(id);
            setModelReady(true);
        } catch (err: any) {
            console.warn("Failed to load model:", err?.message ?? err);
        }
    }, []);

    const processImage = useCallback(async (imageUri: string) => {
        setState({ status: "processing" });
        try {
            const { tensor, previewBase64 } = await preprocessImage(imageUri);
            const prediction = await runInference(
                tensor,
                selectedModelRef.current
            );
            setState({ status: "success", prediction, previewBase64 });
        } catch (err: any) {
            setState({
                status: "error",
                message: err?.message ?? "Unknown error occurred",
            });
        }
    }, []);

    const reset = useCallback(() => {
        setState({ status: "idle" });
    }, []);

    return {
        state,
        modelReady,
        selectedModel,
        setSelectedModel,
        processImage,
        reset,
    };
}
