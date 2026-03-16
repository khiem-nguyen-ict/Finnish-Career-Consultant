/// <reference types="vite/client" />
// ---------------------------------------------------------------------------
// PHASE STATE
// ---------------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL;

export type Phase = 1 | 2 | 3 | 4 | 5;

export interface PhaseState {
    current: Phase;
    jdProvided: boolean;
    motivationAnswered: boolean;
    cvProvided: boolean;
    coverLetterDone: boolean;
}

export const phaseState: PhaseState = {
    current: 1,
    jdProvided: false,
    motivationAnswered: false,
    cvProvided: false,
    coverLetterDone: false,
};

export function markMotivationAnswered(): void {
    phaseState.motivationAnswered = true;
    // If we are still in phase 2, advance to 3 now that motivation is answered
    if (phaseState.current === 2) {
        phaseState.current = 3;
    }
}

// ---------------------------------------------------------------------------
// SEND MESSAGE
// ---------------------------------------------------------------------------

export async function sendMessage(message: string): Promise<string> {
    return fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "message=" + encodeURIComponent(message),
        credentials: "include",
    })
        .then(res => {
            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`);
            }
            return res.json();
        })
        .then(data => {
            // Update phaseState properties instead of reassigning the constant
            if (data.phase) {
                console.log("DATA: ", data);
                phaseState.current = data.phase.current;
                phaseState.jdProvided = data.phase.jdProvided;
                phaseState.motivationAnswered = data.phase.motivationAnswered;
                phaseState.cvProvided = data.phase.cvProvided;
                phaseState.coverLetterDone = data.phase.coverLetterDone;
            }
            return data.response;
        })
        .catch(error => {
            console.error('Error:', error);
            throw error; // Re-throw so caller can handle it
        });
}

// ---------------------------------------------------------------------------
// UTILITY EXPORTS
// ---------------------------------------------------------------------------

export async function resetSession(): Promise<void> {
    try {
        const res = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({ reset: "1" }).toString(),
            credentials: "include",
        });

        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }

        // Update phaseState properties instead of reassigning the constant
        phaseState.current = 1;
        phaseState.jdProvided = false;
        phaseState.motivationAnswered = false;
        phaseState.cvProvided = false;
        phaseState.coverLetterDone = false;

        // Consume JSON response if needed (optional)
        await res.json();

    } catch (error) {
        console.error('Error resetting session:', error);
        throw error; // re-throw so caller can handle it
    }
}

export function getCurrentPhase(): Phase {
    console.log("Get getCurrentPhase", phaseState);
    return phaseState.current;
}