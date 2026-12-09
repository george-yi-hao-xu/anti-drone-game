import gunfireUrl from "~/resources/sound/gunfire-cs-style.wav";

const MAX_VOICES = 4;
const VOLUME = 0.2;

let audioContext: AudioContext | null = null;
let gunfireBuffer: AudioBuffer | null = null;
let bufferPromise: Promise<void> | null = null;
let gainNode: GainNode | null = null;
const activeSources = new Set<AudioBufferSourceNode>();

function getAudioContext() {
    if (audioContext || typeof window === "undefined") {
        return audioContext;
    }

    const AudioContextConstructor =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextConstructor) {
        return null;
    }

    audioContext = new AudioContextConstructor();
    gainNode = audioContext.createGain();
    gainNode.gain.value = VOLUME;
    gainNode.connect(audioContext.destination);
    return audioContext;
}

function loadGunfireBuffer(context: AudioContext) {
    if (!bufferPromise) {
        bufferPromise = fetch(gunfireUrl)
            .then((response) => response.arrayBuffer())
            .then((data) => context.decodeAudioData(data))
            .then((buffer) => {
                gunfireBuffer = buffer;
            })
            .catch(() => {
                bufferPromise = null;
            });
    }

    return bufferPromise;
}

export function prepareGunfireAudio() {
    const context = getAudioContext();
    if (!context) {
        return;
    }

    if (context.state === "suspended") {
        void context.resume().catch(() => undefined);
    }
    void loadGunfireBuffer(context);
}

export function playGunfireSound() {
    const context = getAudioContext();
    if (!context || !gainNode) {
        return;
    }

    if (!gunfireBuffer) {
        void loadGunfireBuffer(context);
        return;
    }

    if (context.state !== "running" || activeSources.size >= MAX_VOICES) {
        return;
    }

    const source = context.createBufferSource();
    source.buffer = gunfireBuffer;
    source.connect(gainNode);
    activeSources.add(source);
    source.onended = () => {
        activeSources.delete(source);
        source.disconnect();
    };
    source.start();
}
