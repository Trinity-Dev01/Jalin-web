export const FEATURE_DIM = 129;
export const BUFFER_SIZE = 18;
export const DYNAMIC_LETTERS = new Set(['J', 'Z', 'R']);

// Match NumPy float32 wrist subtraction and middle-finger scale.
export function normalizeHand(landmarks) {
    if (landmarks.length !== 21) throw new Error('Expected 21 hand landmarks');
    const pts = Float32Array.from(landmarks.flatMap(p => [p.x, p.y, p.z]));
    const wrist = pts.slice(0, 3);
    for (let i = 0; i < pts.length; i++) pts[i] -= wrist[i % 3];
    const scale = Math.fround(Math.sqrt(Math.fround(
        Math.fround(pts[27] * pts[27]) + Math.fround(pts[28] * pts[28]) + Math.fround(pts[29] * pts[29])
    )) + 1e-6);
    for (let i = 0; i < pts.length; i++) pts[i] /= scale;
    return pts;
}

export function extractFeatures(handLandmarks, width, height) {
    const features = new Float32Array(FEATURE_DIM);
    const hands = [...handLandmarks].sort((a, b) => a[0].x - b[0].x).slice(0, 2);
    hands.forEach((hand, i) => features.set(normalizeHand(hand), i * 63));
    if (hands.length === 2) {
        const a = hands[0][0], b = hands[1][0], scale = Math.max(width, height);
        features[126] = (b.x - a.x) * scale;
        features[127] = (b.y - a.y) * scale;
        features[128] = (b.z - a.z) * scale;
    }
    return features;
}

export class FrameBuffer {
    constructor(maxLength = BUFFER_SIZE) { this.maxLength = maxLength; this.frames = []; }
    add(features) {
        this.frames.push(Float32Array.from(features));
        if (this.frames.length > this.maxLength) this.frames.shift();
    }
    temporalFeatures(count = 5) {
        if (this.frames.length < count) return null;
        const result = new Float32Array(count * FEATURE_DIM);
        for (let i = 0; i < count; i++) {
            const index = count === 1 ? 0 : Math.floor(i * (this.frames.length - 1) / (count - 1));
            result.set(this.frames[index], i * FEATURE_DIM);
        }
        return result;
    }
    clear() { this.frames.length = 0; }
}
