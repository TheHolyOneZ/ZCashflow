export interface CreditState {
  owedMinor: number;
  availableMinor: number;
  usedPercent: number;
  overMinor: number;
}

export function creditState(balanceMinor: number, limitMinor: number): CreditState {
  const owedMinor = Math.max(0, -balanceMinor);
  const availableMinor = limitMinor + balanceMinor;
  return {
    owedMinor,
    availableMinor: Math.max(0, availableMinor),
    usedPercent: limitMinor > 0 ? Math.round((owedMinor / limitMinor) * 100) : 0,
    overMinor: Math.max(0, -availableMinor),
  };
}
