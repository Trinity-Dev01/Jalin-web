import { FrameBuffer } from './features.mjs';
import { predictProbabilities } from './forest.mjs';

// The Python live recognizer uses a static forest, seven votes and five stable frames.
export class Predictor {
    constructor(forest) {
        this.forest = forest;
        this.frames = new FrameBuffer();
        this.reset();
    }
    reset() {
        this.frames.clear();
        this.votes = [];
        this.last = null;
        this.stable = 0;
    }
    predict(features) {
        this.frames.add(features);
        let letter = null, confidence = 0;
        if (features.some(value => value !== 0)) {
            const probabilities = predictProbabilities(features, this.forest);
            let best = 0;
            for (let i = 1; i < probabilities.length; i++) if (probabilities[i] > probabilities[best]) best = i;
            confidence = probabilities[best];
            if (confidence >= 0.55) letter = this.forest.labels[best];
        }
        this.votes.push(letter);
        if (this.votes.length > 7) this.votes.shift();
        let smooth = letter, smoothConfidence = confidence;
        if (this.votes.length === 7) {
            const counts = new Map();
            for (const vote of this.votes) counts.set(vote, (counts.get(vote) || 0) + 1);
            let winner = null, count = 0;
            for (const [vote, n] of counts) if (n > count) { winner = vote; count = n; }
            smooth = winner;
            smoothConfidence = count / 7;
        }
        if (!smooth) { this.last = null; this.stable = 0; }
        else if (smooth === this.last) this.stable++;
        else { this.last = smooth; this.stable = 1; }
        return { letter: smooth, confidence: smoothConfidence, stable: this.stable,
            confidenceKind: this.votes.length === 7 ? 'agreement' : 'model' };
    }
}
