// Mirror the input before detection, as in the Python collector and recognizer.
export class Camera {
    constructor(video) {
        this.video = video;
        this.canvas = document.createElement('canvas');
        this.canvas.width = 640;
        this.canvas.height = 480;
        this.context = this.canvas.getContext('2d');
        this.stream = null;
        this.stopped = false;
    }
    async start() {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires localhost or a secure HTTPS page.');
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480 }, audio: false
        });
        if (this.stopped) { stream.getTracks().forEach(track => track.stop()); return; }
        this.stream = stream;
        this.video.srcObject = this.stream;
        await this.video.play();
    }
    frame() {
        if (this.video.readyState < 2 || !this.video.videoWidth) return null;
        this.context.setTransform(-1, 0, 0, 1, 640, 0);
        this.context.drawImage(this.video, 0, 0, 640, 480);
        return this.canvas;
    }
    stop() {
        this.stopped = true;
        this.stream?.getTracks().forEach(track => track.stop());
        if (this.video.srcObject === this.stream) this.video.srcObject = null;
        this.stream = null;
    }
}
