/* Browser-side BISINDO fingerspelling, shared by the public and dashboard translators. */
(function () {
    "use strict";
    const moduleUrl = new URL("js/bisindo/recognition.mjs", document.baseURI);
    const cameraUrl = new URL("js/bisindo/camera.mjs", document.baseURI);
    function mount(root) {
        if (!root) return { stop() {} };
        root.innerHTML = `
            <div class="sign-rec-preview">
                <video playsinline muted hidden></video>
                <span class="sign-rec-placeholder">Camera preview</span>
            </div>
            <p class="sign-rec-status" role="status" aria-live="polite">Camera is off.</p>
            <div class="sign-rec-actions">
                <button type="button" data-rec-start>Start camera</button>
                <button type="button" data-rec-stop disabled>Stop camera</button>
            </div>
            <label class="sign-rec-label">Recognized text
                <textarea data-rec-text rows="3" maxlength="500" placeholder="Recognized letters appear here"></textarea>
            </label>
            <div class="sign-rec-actions">
                <button type="button" data-rec-space>Space</button>
                <button type="button" data-rec-back>Backspace</button>
                <button type="button" data-rec-clear>Clear</button>
            </div>
            <p class="sign-rec-help">Fingerspell one letter at a time. Use Space or Backspace to edit the text. Recognition runs in your browser.</p>`;
        const $ = s => root.querySelector(s);
        const video = $("video"), placeholder = $(".sign-rec-placeholder"), status = $(".sign-rec-status");
        const start = $("[data-rec-start]"), stopButton = $("[data-rec-stop]"), output = $("[data-rec-text]");
        let camera = null, recognizer = null, animation = 0, generation = 0, lastFrame = -1, lastTime = -1;
        function append(text) {
            output.value = (output.value + text).slice(0, 500);
            output.dispatchEvent(new Event("input", { bubbles: true }));
        }
        function stop() {
            generation++;
            cancelAnimationFrame(animation);
            camera?.stop(); camera = null;
            recognizer?.close(); recognizer = null;
            video.hidden = true; placeholder.hidden = false;
            start.disabled = false; stopButton.disabled = true;
            lastFrame = lastTime = -1;
            status.textContent = "Camera is off.";
        }
        function tick(version, time) {
            if (version !== generation || !root.isConnected) { stop(); return; }
            try {
                if (time - lastTime >= 33 && video.currentTime !== lastFrame) {
                    const frame = camera.frame();
                    if (frame) {
                        lastTime = time; lastFrame = video.currentTime;
                        const result = recognizer.process(frame, time);
                        if (result.letter) {
                            const percent = Math.round(result.confidence * 100);
                            status.textContent = result.confidenceKind === "agreement"
                                ? "Detected letter: " + result.letter + " · Vote agreement: " + percent + "%"
                                : "Detected letter: " + result.letter + " · Model confidence: " + percent + "%";
                            if (result.stable === 5 && !output.value.endsWith(result.letter)) append(result.letter);
                        } else status.textContent = "Show a clear hand sign to the camera.";
                    }
                }
                animation = requestAnimationFrame(t => tick(version, t));
            } catch (_) {
                stop(); status.textContent = "Recognition could not continue. Please try again.";
            }
        }
        start.addEventListener("click", async () => {
            const version = ++generation;
            start.disabled = true; stopButton.disabled = false;
            status.textContent = "Requesting camera access…";
            let incomingCamera = null, incomingRecognizer = null;
            try {
                const { Camera } = await import(cameraUrl.href);
                if (version !== generation) return;
                incomingCamera = new Camera(video);
                camera = incomingCamera;
                video.hidden = false; placeholder.hidden = true;
                await incomingCamera.start();
                if (version !== generation || !root.isConnected) { incomingCamera.stop(); return; }
                status.textContent = "Loading BISINDO recognition…";
                const { createRecognizer } = await import(moduleUrl.href);
                incomingRecognizer = await createRecognizer();
                if (version !== generation || !root.isConnected) { incomingRecognizer.close(); incomingCamera.stop(); return; }
                recognizer = incomingRecognizer;
                status.textContent = "Processing camera frames…";
                animation = requestAnimationFrame(t => tick(version, t));
            } catch (error) {
                incomingCamera?.stop(); incomingRecognizer?.close();
                if (version !== generation) return;
                stop();
                status.textContent = error.name === "NotAllowedError"
                    ? "Camera access was denied or the camera is unavailable."
                    : error.message?.includes("secure HTTPS") ? error.message
                    : "Could not start camera recognition. Check camera access and try again.";
            }
        });
        stopButton.addEventListener("click", stop);
        $("[data-rec-space]").addEventListener("click", () => append(" "));
        $("[data-rec-back]").addEventListener("click", () => {
            output.value = output.value.slice(0, -1);
            output.dispatchEvent(new Event("input", { bubbles: true }));
        });
        $("[data-rec-clear]").addEventListener("click", () => {
            output.value = "";
            output.dispatchEvent(new Event("input", { bubbles: true }));
        });
        const onVisibility = () => { if (document.hidden) stop(); };
        const observer = new MutationObserver(() => {
            if (!root.isConnected) { stop(); observer.disconnect(); document.removeEventListener("visibilitychange", onVisibility); }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        document.addEventListener("visibilitychange", onVisibility);
        return { stop };
    }
    window.JalinSignRecognition = { mount };
})();
