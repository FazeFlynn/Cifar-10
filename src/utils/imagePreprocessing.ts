import { manipulateAsync, SaveFormat } from "expo-image-manipulator";

// ─── Minimal PNG Parser ───────────────────────────────────────────────────────
// Handles standard 8-bit Grayscale/RGB/RGBA without interlacing.
// expo-image-manipulator produces standard PNGs so this covers all cases.

function pngInflate(data: Uint8Array): Uint8Array {
    // Simple zlib inflate (skip 2-byte zlib header, use DecompressionStream if available,
    // otherwise manual deflate). We implement a minimal inflate for RN compatibility.

    const MAXBITS = 15;
    let pos = 2; // skip zlib header (CMF + FLG)
    let bitBuf = 0;
    let bitCnt = 0;
    const output: number[] = [];

    function bits(n: number): number {
        while (bitCnt < n) {
            if (pos >= data.length) throw new Error("PNG inflate: unexpected end of data");
            bitBuf |= data[pos++] << bitCnt;
            bitCnt += 8;
        }
        const val = bitBuf & ((1 << n) - 1);
        bitBuf >>= n;
        bitCnt -= n;
        return val;
    }

    function buildTree(lengths: number[]): { counts: number[]; symbols: number[] } {
        const counts = new Array(MAXBITS + 1).fill(0);
        const symbols: number[] = [];
        for (const l of lengths) if (l) counts[l]++;
        const offsets = new Array(MAXBITS + 1).fill(0);
        for (let i = 1; i <= MAXBITS; i++) offsets[i] = offsets[i - 1] + counts[i - 1];
        for (let i = 0; i < lengths.length; i++) {
            if (lengths[i]) symbols[offsets[lengths[i]]++] = i;
        }
        return { counts, symbols };
    }

    function decode(tree: { counts: number[]; symbols: number[] }): number {
        let code = 0;
        let first = 0;
        let idx = 0;
        for (let len = 1; len <= MAXBITS; len++) {
            code |= bits(1);
            const count = tree.counts[len];
            if (code < first + count) return tree.symbols[idx + (code - first)];
            idx += count;
            first = (first + count) << 1;
            code <<= 1;
        }
        throw new Error("PNG inflate: invalid code");
    }

    // Fixed Huffman tables
    function fixedLitLenTree() {
        const lengths = new Array(288);
        for (let i = 0; i <= 143; i++) lengths[i] = 8;
        for (let i = 144; i <= 255; i++) lengths[i] = 9;
        for (let i = 256; i <= 279; i++) lengths[i] = 7;
        for (let i = 280; i <= 287; i++) lengths[i] = 8;
        return buildTree(lengths);
    }

    function fixedDistTree() {
        const lengths = new Array(30).fill(5);
        return buildTree(lengths);
    }

    const lenBase = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    const lenExtra = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    const distBase = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    const distExtra = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];

    function inflateBlock(litLenTree: ReturnType<typeof buildTree>, distTree: ReturnType<typeof buildTree>) {
        for (; ;) {
            const sym = decode(litLenTree);
            if (sym === 256) break;
            if (sym < 256) {
                output.push(sym);
            } else {
                const li = sym - 257;
                const length = lenBase[li] + bits(lenExtra[li]);
                const di = decode(distTree);
                const dist = distBase[di] + bits(distExtra[di]);
                for (let i = 0; i < length; i++) {
                    output.push(output[output.length - dist]);
                }
            }
        }
    }

    let bfinal = 0;
    while (!bfinal) {
        bfinal = bits(1);
        const btype = bits(2);

        if (btype === 0) {
            // Stored block
            bitBuf = 0;
            bitCnt = 0;
            const len = data[pos] | (data[pos + 1] << 8);
            pos += 4; // skip len and nlen
            for (let i = 0; i < len; i++) output.push(data[pos++]);
        } else if (btype === 1) {
            // Fixed Huffman
            inflateBlock(fixedLitLenTree(), fixedDistTree());
        } else if (btype === 2) {
            // Dynamic Huffman
            const hlit = bits(5) + 257;
            const hdist = bits(5) + 1;
            const hclen = bits(4) + 4;
            const clOrder = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
            const clLengths = new Array(19).fill(0);
            for (let i = 0; i < hclen; i++) clLengths[clOrder[i]] = bits(3);
            const clTree = buildTree(clLengths);

            const allLengths: number[] = [];
            while (allLengths.length < hlit + hdist) {
                const s = decode(clTree);
                if (s < 16) {
                    allLengths.push(s);
                } else if (s === 16) {
                    const rep = bits(2) + 3;
                    const prev = allLengths[allLengths.length - 1];
                    for (let i = 0; i < rep; i++) allLengths.push(prev);
                } else if (s === 17) {
                    const rep = bits(3) + 3;
                    for (let i = 0; i < rep; i++) allLengths.push(0);
                } else {
                    const rep = bits(7) + 11;
                    for (let i = 0; i < rep; i++) allLengths.push(0);
                }
            }

            inflateBlock(
                buildTree(allLengths.slice(0, hlit)),
                buildTree(allLengths.slice(hlit, hlit + hdist))
            );
        } else {
            throw new Error("PNG inflate: invalid block type");
        }
    }

    return new Uint8Array(output);
}

function parsePNG(base64: string): { width: number; height: number; pixels: Uint8Array } {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    // Verify PNG signature
    const sig = [137, 80, 78, 71, 13, 10, 26, 10];
    for (let i = 0; i < 8; i++) {
        if (bytes[i] !== sig[i]) throw new Error("Not a valid PNG");
    }

    let width = 0, height = 0, bitDepth = 0, colorType = 0;
    const idatChunks: Uint8Array[] = [];
    let offset = 8;

    while (offset < bytes.length) {
        const len = (bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3];
        const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
        const chunkData = bytes.slice(offset + 8, offset + 8 + len);

        if (type === "IHDR") {
            width = (chunkData[0] << 24) | (chunkData[1] << 16) | (chunkData[2] << 8) | chunkData[3];
            height = (chunkData[4] << 24) | (chunkData[5] << 16) | (chunkData[6] << 8) | chunkData[7];
            bitDepth = chunkData[8];
            colorType = chunkData[9];
        } else if (type === "IDAT") {
            idatChunks.push(chunkData);
        } else if (type === "IEND") {
            break;
        }

        offset += 12 + len; // 4 length + 4 type + data + 4 crc
    }

    if (bitDepth !== 8) throw new Error(`Unsupported bit depth: ${bitDepth}`);

    // Channels per color type
    let channels: number;
    switch (colorType) {
        case 0: channels = 1; break; // Grayscale
        case 2: channels = 3; break; // RGB
        case 4: channels = 2; break; // Grayscale + Alpha
        case 6: channels = 4; break; // RGBA
        default: throw new Error(`Unsupported color type: ${colorType}`);
    }

    // Combine IDAT chunks
    const totalLen = idatChunks.reduce((s, c) => s + c.length, 0);
    const compressed = new Uint8Array(totalLen);
    let pos = 0;
    for (const chunk of idatChunks) {
        compressed.set(chunk, pos);
        pos += chunk.length;
    }

    const decompressed = pngInflate(compressed);

    // Reconstruct scanlines with PNG filters
    const stride = width * channels;
    const pixels = new Uint8Array(width * height * channels);

    let srcOff = 0;
    for (let y = 0; y < height; y++) {
        const filter = decompressed[srcOff++];
        const rowStart = y * stride;
        const prevRowStart = (y - 1) * stride;

        for (let x = 0; x < stride; x++) {
            const raw = decompressed[srcOff++];
            const a = x >= channels ? pixels[rowStart + x - channels] : 0;
            const b = y > 0 ? pixels[prevRowStart + x] : 0;
            const c = (x >= channels && y > 0) ? pixels[prevRowStart + x - channels] : 0;

            let val: number;
            switch (filter) {
                case 0: val = raw; break;
                case 1: val = (raw + a) & 0xff; break;
                case 2: val = (raw + b) & 0xff; break;
                case 3: val = (raw + ((a + b) >> 1)) & 0xff; break;
                case 4: {
                    // Paeth predictor
                    const p = a + b - c;
                    const pa = Math.abs(p - a);
                    const pb = Math.abs(p - b);
                    const pc = Math.abs(p - c);
                    const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
                    val = (raw + pr) & 0xff;
                    break;
                }
                default: throw new Error(`Unknown PNG filter: ${filter}`);
            }
            pixels[rowStart + x] = val;
        }
    }

    return { width, height, pixels };
}

// ─── RGB Tensor Extraction ────────────────────────────────────────────────────

function extractRGBTensor(
    pixels: Uint8Array,
    width: number,
    height: number,
    channels: number
): Float32Array {
    // Models expect raw pixel values in 0–255 range (input name: "raw_image_0_255")
    const tensor = new Float32Array(width * height * 3);
    let ti = 0;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const pi = (y * width + x) * channels;

            if (channels === 1) {
                // Grayscale → replicate to RGB
                const v = pixels[pi];
                tensor[ti++] = v;
                tensor[ti++] = v;
                tensor[ti++] = v;
            } else if (channels === 2) {
                // Grayscale + Alpha → replicate gray to RGB (ignore alpha)
                const v = pixels[pi];
                tensor[ti++] = v;
                tensor[ti++] = v;
                tensor[ti++] = v;
            } else {
                // RGB or RGBA → take R, G, B (ignore alpha if present)
                tensor[ti++] = pixels[pi];
                tensor[ti++] = pixels[pi + 1];
                tensor[ti++] = pixels[pi + 2];
            }
        }
    }

    return tensor;
}

// ─── BMP Preview Generation (24-bit color) ────────────────────────────────────

function rgbToBase64BMP(
    pixels: Uint8Array,
    width: number,
    height: number,
    channels: number
): string {
    const rowSize = Math.ceil((width * 3) / 4) * 4; // Row padded to 4 bytes
    const pixelDataSize = rowSize * height;
    const fileSize = 54 + pixelDataSize;
    const bmp = new Uint8Array(fileSize);

    // BMP Header
    bmp[0] = 0x42; bmp[1] = 0x4d; // "BM"
    bmp[2] = fileSize & 0xff;
    bmp[3] = (fileSize >> 8) & 0xff;
    bmp[4] = (fileSize >> 16) & 0xff;
    bmp[5] = (fileSize >> 24) & 0xff;
    bmp[10] = 54; // Pixel data offset

    // DIB Header (BITMAPINFOHEADER)
    bmp[14] = 40; // Header size
    bmp[18] = width & 0xff;
    bmp[19] = (width >> 8) & 0xff;
    bmp[22] = height & 0xff;
    bmp[23] = (height >> 8) & 0xff;
    bmp[26] = 1; // Color planes
    bmp[28] = 24; // Bits per pixel

    // Pixel data (BMP stores bottom-to-top, BGR order)
    for (let y = 0; y < height; y++) {
        const bmpRow = (height - 1 - y) * rowSize;
        for (let x = 0; x < width; x++) {
            const pi = (y * width + x) * channels;
            const bi = 54 + bmpRow + x * 3;

            let r: number, g: number, b: number;
            if (channels === 1) {
                r = g = b = pixels[pi];
            } else if (channels === 2) {
                r = g = b = pixels[pi];
            } else {
                r = pixels[pi];
                g = pixels[pi + 1];
                b = pixels[pi + 2];
            }

            bmp[bi] = b;     // Blue
            bmp[bi + 1] = g; // Green
            bmp[bi + 2] = r; // Red
        }
    }

    // Base64 encode
    let binary = "";
    for (let i = 0; i < bmp.length; i++) binary += String.fromCharCode(bmp[i]);
    return btoa(binary);
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface PreprocessResult {
    tensor: Float32Array;    // length 3072 (32×32×3), raw pixel values [0,255]
    previewBase64: string;   // Base64 BMP for debug display
}

export async function preprocessImage(imageUri: string): Promise<PreprocessResult> {
    // Step 1: Resize to 32×32 using expo-image-manipulator
    const manipulated = await manipulateAsync(
        imageUri,
        [{ resize: { width: 32, height: 32 } }],
        { format: SaveFormat.PNG, base64: true }
    );

    if (!manipulated.base64) {
        throw new Error("Failed to get base64 from image manipulation");
    }

    // Step 2: Parse PNG to get raw pixel data
    const { width, height, pixels } = parsePNG(manipulated.base64);

    // Determine channels from pixel data length
    const totalPixels = width * height;
    const channels = pixels.length / totalPixels;

    // Step 3: Extract RGB tensor with raw 0–255 values (models expect "raw_image_0_255")
    const tensor = extractRGBTensor(pixels, width, height, channels);

    // Step 4: Generate BMP preview for display
    const previewBase64 = rgbToBase64BMP(pixels, width, height, channels);

    return { tensor, previewBase64 };
}
