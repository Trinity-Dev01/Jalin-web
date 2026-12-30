import { FilesetResolver, HandLandmarker } from '../../assets/bisindo/vision/vision_bundle.mjs';

const assets = new URL('../../assets/bisindo/', import.meta.url);
export async function createHandDetector() {
    const files = await FilesetResolver.forVisionTasks(new URL('vision/wasm', assets).href);
    return HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: new URL('hand_landmarker.task', assets).href },
        runningMode: 'VIDEO', numHands: 2,
        minHandDetectionConfidence: 0.7, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5
    });
}
