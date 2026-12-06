import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rateLimit.js";

describe("createRateLimiter", () => {
  it("przepuszcza do limitu, potem blokuje", () => {
    // Arrange
    const limiter = createRateLimiter(3, 1000);

    // Act
    const results = [0, 10, 20, 30].map((t) => limiter.take("a", t));

    // Assert
    expect(results).toEqual([true, true, true, false]);
  });

  it("liczy limity osobno dla każdego klucza", () => {
    // Arrange
    const limiter = createRateLimiter(1, 1000);

    // Act
    const firstA = limiter.take("a", 0);
    const firstB = limiter.take("b", 0);
    const secondA = limiter.take("a", 1);

    // Assert
    expect(firstA).toBe(true);
    expect(firstB).toBe(true);
    expect(secondA).toBe(false);
  });

  it("zwalnia miejsce po upływie okna", () => {
    // Arrange
    const limiter = createRateLimiter(1, 1000);

    // Act
    const first = limiter.take("a", 0);
    const insideWindow = limiter.take("a", 999);
    const afterWindow = limiter.take("a", 1000);

    // Assert
    expect(first).toBe(true);
    expect(insideWindow).toBe(false);
    expect(afterWindow).toBe(true);
  });

  it("zablokowane próby nie przedłużają okna", () => {
    // Arrange
    const limiter = createRateLimiter(1, 1000);
    limiter.take("a", 0);
    limiter.take("a", 500);

    // Act
    const afterWindow = limiter.take("a", 1000);

    // Assert
    expect(afterWindow).toBe(true);
  });
});
