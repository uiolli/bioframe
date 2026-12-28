// Aspetta che BioFrame risponda, al massimo un minuto. Uscita 0 se risponde.
const end = Date.now() + 60_000
let ready = false
while (!ready && Date.now() < end) {
  ready = await fetch('http://127.0.0.1:48731/api/status', { signal: AbortSignal.timeout(3000) })
    .then(async res => res.ok && typeof (await res.json()).configured === 'boolean', () => false)
  if (!ready) await new Promise(resolve => setTimeout(resolve, 500))
}
process.exitCode = ready ? 0 : 1
