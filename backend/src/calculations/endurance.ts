function r1(n: number) { return Math.round(n * 10) / 10 }

export function calcVo2max(testType: string, testValue: number): number {
  switch (testType) {
    case 'cooper': return r1((testValue - 504.9) / 44.73)
    // Léger 1988, adulti: 6,0 × velocità − 27,4. Livello 1 = 8,5 km/h, +0,5 a ogni livello;
    // i decimali del livello sono le navette e non cambiano la velocità.
    case 'beep':   return r1(6 * (8 + 0.5 * Math.floor(testValue)) - 27.4)
    default:       return r1(testValue)
  }
}
