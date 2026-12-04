/** A started booth (or an invitation being opened) must not be abandoned silently. */
export function shouldConfirmBoothExit(step: number, openingInvitation: boolean): boolean {
    return openingInvitation || step > 1;
}
