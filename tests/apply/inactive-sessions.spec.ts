import { describe, expect, it } from "vitest";
import { calculateSystemDiff } from "../../src/apply/system";
import {
  SystemConfigType,
  type SystemConfig,
} from "../../src/types/config/system";
import type { ServerConfigurationSchema } from "../../src/types/schema/system";

describe("paused session timeout", () => {
  it.each([60, 0])("reconciles a timeout of %i minutes", (minutes: number) => {
    const current: ServerConfigurationSchema = {
      ServerName: "Media server",
      InactiveSessionThreshold: minutes === 0 ? 60 : 0,
    };
    const desired: SystemConfig = SystemConfigType.parse({
      inactiveSessionThreshold: minutes,
    });

    const updated: ServerConfigurationSchema | undefined = calculateSystemDiff(
      current,
      desired,
    );

    expect(updated).toEqual({
      ServerName: "Media server",
      InactiveSessionThreshold: minutes,
    });
    expect(calculateSystemDiff(updated ?? current, desired)).toBeUndefined();
  });

  it("preserves the timeout when it is omitted", () => {
    const current: ServerConfigurationSchema = {
      ServerName: "Media server",
      InactiveSessionThreshold: 60,
    };
    const desired: SystemConfig = SystemConfigType.parse({
      serverName: "Renamed server",
    });

    expect(calculateSystemDiff(current, desired)).toEqual({
      ServerName: "Renamed server",
      InactiveSessionThreshold: 60,
    });
  });

  it.each([-1, 1.5])(
    "rejects an invalid timeout of %s minutes",
    (minutes: number) => {
      expect(
        SystemConfigType.safeParse({ inactiveSessionThreshold: minutes })
          .success,
      ).toBe(false);
    },
  );
});
