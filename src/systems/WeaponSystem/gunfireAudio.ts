import gunfireUrl from "~/resources/sound/gunfire-cs-style.wav";

const POOL_SIZE = 6

const shotsPool = typeof Audio === "undefined"
    ? []
    : Array.from({ length: POOL_SIZE }, () => {
        const shotAudio = new Audio(gunfireUrl);
        shotAudio.preload = "auto";
        shotAudio.volume = 0.2;
        return shotAudio;
    });

let nextShot = 0;

export function playGunfireSound() {
    const currentShot = shotsPool[nextShot];
    if (!currentShot) return;

    nextShot = (nextShot + 1) % shotsPool.length;
    currentShot.currentTime = 0;
    void currentShot.play().catch(() => undefined);
}
