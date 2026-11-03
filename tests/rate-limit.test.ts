import { RateLimiter } from "@/lib/rate-limit";

it("allows up to the limit per window, then blocks, then recovers", () => {
  const rl = new RateLimiter(3, 1000);
  expect([rl.allow("ip", 0), rl.allow("ip", 1), rl.allow("ip", 2), rl.allow("ip", 3)]).toEqual([true, true, true, false]);
  expect(rl.allow("other", 3)).toBe(true);
  expect(rl.allow("ip", 1001)).toBe(true);
});
