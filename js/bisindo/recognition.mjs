import { createHandDetector } from './landmarks.mjs';
import { extractFeatures } from './features.mjs';
import { loadForest } from './forest.mjs';
import { Predictor } from './predictor.mjs';

const forestUrl = new URL('../../assets/bisindo/forest.json', import.meta.url);
let forestPromise;
export async function createRecognizer() {
    if (!forestPromise) forestPromise = loadForest(forestUrl).catch(error => { forestPromise = null; throw error; });
    const forest = await forestPromise;
    const detector = await createHandDetector();
    const predictor = new Predictor(forest);
    return {
        process(frame, timestamp) {
            const result = detector.detectForVideo(frame, timestamp);
            const features = extractFeatures(result.landmarks || [], frame.width, frame.height);
            return predictor.predict(features);
        },
        close() { detector.close(); predictor.reset(); }
    };
}
