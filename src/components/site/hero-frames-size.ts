// The hero frames' stage at full size, in px. Shared by HeroFrames (a client
// module, which draws into it) and HomeHero (a server component, which
// reserves the box before the frames arrive): a constant exported from a
// "use client" file reaches a server component as a client reference, not a
// number, so it lives here.
export const HERO_FRAMES_W = 560;
export const HERO_FRAMES_H = 600;
