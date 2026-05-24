function r1(n: number) { return Math.round(n * 10) / 10 }

export function calcVo2max(testType: string, testValue: number): number {
  switch (testType) {
    case 'cooper': return r1((testValue - 504.9) / 44.73)
    case 'beep':   return r1(testValue * 1.11 + 17.5)
    default:       return r1(testValue)
  }
}
