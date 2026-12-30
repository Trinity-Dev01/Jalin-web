# BISINDO browser recognition

The Sign to text tab on the landing page and dashboard runs hand detection and
classification in the browser. Camera frames remain in the browser. The PHP
application and its database continue to serve the rest of JALIN.

## Deploy

1. Upload the existing PHP application as usual, including `js/bisindo/`,
   `js/sign-recognition.js`, `js/language.js` and the entire `assets/bisindo/`
   directory. Keep the WebAssembly and model files together with their existing
   relative paths. Include the MediaPipe license and notice.
2. Serve the site over HTTPS. Camera access also works on localhost during
   development. Visitors must grant camera permission.
3. Ensure the host serves `.mjs` as JavaScript and `.wasm` as
   `application/wasm`. The `.task` and `.json` files must be downloadable.
4. Open Sign to text, start the camera and hold a letter briefly. Use Space and
   Backspace to edit the result. Change the sign before entering the same
   letter again, or insert a space manually.

No Python service or Node server is needed for recognition. The old Python
project and PHP proxy remain in the source tree for reference and existing
integrations. The new browser interface does not call the proxy. The Python
virtual environment, build tools and original training dataset need not be
uploaded for the browser feature.

## What was migrated

* MediaPipe Python hand detection was replaced with MediaPipe Tasks Vision
  WebAssembly, using the original hand landmark model, two hands and the
  original detection thresholds.
* The JavaScript feature extractor preserves wrist normalization, hand
  ordering, relative wrist coordinates and the 129-value input. Frames are
  mirrored and resized to 640 by 480 as in the Python webcam workflow.
* The original scikit-learn Random Forest was exported tree by tree, with its
  scaler and class order. The browser evaluates those trees directly. No
  retraining or replacement classifier was used.
* The seven-frame vote and five stable frames follow the Python recognizer.
  The original frame buffer and temporal sampling are available in the feature
  module. The trained forest uses one 129-value frame at a time. Although the
  Python source declares J, Z and R as dynamic letters, its live classifier
  does not consume temporal features. Movement-dependent letters and full
  sentences therefore remain unvalidated.
* After the vote window fills, the displayed percentage is vote agreement.
  Before then it is the forest's probability for the current prediction.
  These numbers do not establish real-world accuracy.

## Validation

The exported forest matched Python probabilities on 512 sampled dataset rows
with a maximum difference of approximately 2.3e-16. Feature extraction matched
the Python implementation on 60 generated landmark cases with a maximum
difference below 5e-7. Browser checks used Edge with a simulated camera at
desktop, tablet and mobile viewport sizes and checked camera start, stop,
permission denial and horizontal overflow. Real signer accuracy, lighting,
camera quality and browser/device compatibility still need field testing.

## Rebuild and repeat checks

These are development tools only. The checked-in browser assets are ready to
host. To rebuild after changing the original model, install Node.js and the
Python dependencies from `bisindo-recognition/requirements.txt` in a local
virtual environment, then run from the project root.

```powershell
npm.cmd ci --prefix tools/bisindo-build
node tools/bisindo-build/copy-assets.cjs
& .\bisindo-recognition\.venv\Scripts\python.exe tools/bisindo-build/export_forest.py
& .\bisindo-recognition\.venv\Scripts\python.exe tools/bisindo-build/validate.py
node tools/bisindo-build/browser-check.cjs
```

The browser check uses Edge on Windows by default. Set `BISINDO_BROWSER` to
another Chromium executable if needed. It starts a temporary PHP development
server on port 8097. Set `BISINDO_URL` to check an already running local site.
