/**
 * The places that have already shown her how, this visit. Coming back to one is a good place to stop, so it doesn't
 * nudge her twice. An update reloads the page mid-visit, and hands these over so she isn't greeted all over again.
 */
const welcomed = new Set<string>()

export const wasWelcomed = (id: string) => welcomed.has(id)
export const markWelcomed = (id: string) => void welcomed.add(id)

export const allWelcomed = (): string[] => [...welcomed]
