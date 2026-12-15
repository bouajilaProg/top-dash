export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { startAvailabilityMonitor } = await import("./lib/availability-monitor");
    startAvailabilityMonitor();
  }
}
