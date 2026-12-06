/**
 * Audio and video calls in chat are paused (owner 2026-12-06: "silence audio call and video call from
 * the chat page"). The call buttons are hidden and an incoming call from an old copy of the app is
 * turned down quietly (no ringing). SOS alerts are separate and are NOT affected. Set to false (and
 * CALLS_PAUSED on the server) to bring calls back.
 */
export const CALLS_PAUSED = true;
