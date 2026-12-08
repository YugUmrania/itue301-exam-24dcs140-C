function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * Number(weightKg);
  const multiplier = serviceType === 'express' ? 1.5 : 1;

  return Math.round(base * multiplier);
}

module.exports = calculateCharge;
