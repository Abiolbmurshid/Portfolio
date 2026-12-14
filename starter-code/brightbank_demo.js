// Fictional, local-only balance example. Not banking software.
let demoBalance = 284500;
function applyDemoChange(amount, direction = 1) {
  if (!Number.isFinite(amount) || amount < 1) return null;
  demoBalance += amount * direction;
  return demoBalance;
}
