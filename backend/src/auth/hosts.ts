const LOCAL = /^(localhost|127\.0\.0\.1)(:\d+)?$/i
const TAILSCALE = /^[a-z0-9-]+(\.[a-z0-9-]+)+\.ts\.net(:\d+)?$/i

/**
 * Nomi con cui si arriva a BioFrame: questo computer o la rete Tailscale.
 * Un sito estraneo può far puntare il proprio nome a 127.0.0.1 e parlare con il programma: qui si ferma.
 */
export const isAllowedHost = (host: string | undefined) => !!host && (LOCAL.test(host) || TAILSCALE.test(host))
