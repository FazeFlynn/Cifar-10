// ─── Types ────────────────────────────────────────────────────────────────────

export type ModelId = "basic_cnn" | "deep_cnn" | "optimized_cnn";

export interface ModelInfo {
    id: ModelId;
    label: string;
    description: string;
    accuracy: string;
    best?: boolean;
}

export const MODEL_REGISTRY: ModelInfo[] = [
    {
        id: "optimized_cnn",
        label: "Optimized CNN",
        description: "Best accuracy, largest model",
        accuracy: "~93%",
        best: true,
    },
    {
        id: "deep_cnn",
        label: "Deep CNN",
        description: "Good accuracy, medium size",
        accuracy: "~91%",
    },
    {
        id: "basic_cnn",
        label: "Basic CNN",
        description: "Fastest, smallest model",
        accuracy: "~88%",
    },
];

export const CIFAR10_CLASSES = [
    "Airplane",
    "Automobile",
    "Bird",
    "Cat",
    "Deer",
    "Dog",
    "Frog",
    "Horse",
    "Ship",
    "Truck",
];

export interface PredictionResult {
    classIndex: number;
    className: string;
    confidence: number;
    allProbabilities: number[];
    modelId: ModelId;
}

// ─── Model Assets ─────────────────────────────────────────────────────────────

const MODEL_ASSETS: Record<ModelId, ReturnType<typeof require>> = {
    basic_cnn: require("../../assets/model/basic_model.tflite"),
    deep_cnn: require("../../assets/model/deep_model.tflite"),
    optimized_cnn: require("../../assets/model/optimized_model.tflite"),
};

// ─── Model Cache ──────────────────────────────────────────────────────────────

let cachedModelId: ModelId | null = null;
let cachedModel: any = null;

async function loadModel(modelId: ModelId) {
    if (cachedModelId === modelId && cachedModel) {
        return cachedModel;
    }

    // Lazy import to avoid TurboModule crash in Expo Go
    const { loadTensorflowModel } = require("react-native-fast-tflite");

    if (cachedModel) {
        try {
            cachedModel = null;
        } catch (_) {
            // ignore cleanup errors
        }
    }

    const asset = MODEL_ASSETS[modelId];
    cachedModel = await loadTensorflowModel(asset);
    cachedModelId = modelId;
    return cachedModel;
}

// ─── Softmax ──────────────────────────────────────────────────────────────────

function softmaxIfNeeded(values: number[]): number[] {
    const sum = values.reduce((a, b) => a + b, 0);
    // If values already sum close to 1, assume they're probabilities
    if (Math.abs(sum - 1.0) < 0.05) return values;

    // Apply softmax
    const max = Math.max(...values);
    const exps = values.map((v) => Math.exp(v - max));
    const expSum = exps.reduce((a, b) => a + b, 0);
    return exps.map((e) => e / expSum);
}

// ─── Inference ────────────────────────────────────────────────────────────────

export async function runInference(
    inputTensor: Float32Array,
    modelId: ModelId
): Promise<PredictionResult> {
    const model = await loadModel(modelId);

    if (!inputTensor || inputTensor.length !== 3072) {
        throw new Error(
            `Invalid input tensor: expected 3072 elements, got ${inputTensor?.length}`
        );
    }

    const input = new Float32Array(3072);
    input.set(inputTensor);

    const outputs = model.runSync([input]);
    // Output is FLOAT16 — convert to regular number array
    const raw = outputs[0];
    const probabilities: number[] = [];
    for (let i = 0; i < raw.length; i++) probabilities.push(Number(raw[i]));
    const normalized = softmaxIfNeeded(probabilities);

    let maxIdx = 0;
    let maxVal = normalized[0];
    for (let i = 1; i < normalized.length; i++) {
        if (normalized[i] > maxVal) {
            maxVal = normalized[i];
            maxIdx = i;
        }
    }

    return {
        classIndex: maxIdx,
        className: CIFAR10_CLASSES[maxIdx],
        confidence: maxVal,
        allProbabilities: normalized,
        modelId,
    };
}

export async function preloadModel(modelId: ModelId): Promise<void> {
    await loadModel(modelId);
}
