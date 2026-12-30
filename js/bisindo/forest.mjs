export function predictProbabilities(features, forest) {
    if (features.length !== 129 || forest.format !== 1) throw new Error('Invalid forest input');
    const scaled = new Float32Array(129);
    for (let i = 0; i < scaled.length; i++) {
        scaled[i] = Math.fround(Math.fround(features[i] - forest.mean[i]) / forest.scale[i]);
    }
    const probabilities = new Float64Array(forest.labels.length);
    for (const tree of forest.trees) {
        let node = tree[0];
        while (node[0] !== -1) node = tree[scaled[node[0]] <= node[1] ? node[2] : node[3]];
        for (const [index, value] of node[1]) probabilities[index] += value;
    }
    for (let i = 0; i < probabilities.length; i++) probabilities[i] /= forest.trees.length;
    return probabilities;
}

export async function loadForest(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Could not load the BISINDO classifier');
    const forest = await response.json();
    if (forest.format !== 1 || forest.mean.length !== 129 || forest.scale.length !== 129 || !forest.trees.length) {
        throw new Error('Invalid BISINDO classifier');
    }
    return forest;
}
