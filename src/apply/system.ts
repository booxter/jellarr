import { logger } from "../lib/logger";
import { ChangeSetBuilder, AtomicChangeSetBuilder } from "../lib/changeset";
import type { JellyfinClient } from "../api/jellyfin.types";
import { mapSystemConfigurationConfigToSchema } from "../mappers/system";
import { type SystemConfig } from "../types/config/system";
import { type ServerConfigurationSchema } from "../types/schema/system";
import { deepEqual } from "fast-equals";
import { diff, applyChangeset, Operation, type IChange } from "json-diff-ts";

export function calculateSystemDiff(
  current: ServerConfigurationSchema,
  desired: SystemConfig,
): ServerConfigurationSchema | undefined {
  const next: ServerConfigurationSchema =
    mapSystemConfigurationConfigToSchema(desired);

  const patch: IChange[] = new AtomicChangeSetBuilder([
    ...new ChangeSetBuilder(
      diff(current, next, { treatTypeChangeAsReplace: false }),
    )
      .withKey("ServerName")
      .withoutRemoves()
      .atomize()
      .toArray(),

    ...new ChangeSetBuilder(
      diff(current, next, { treatTypeChangeAsReplace: false }),
    )
      .withKey("LibraryScanFanoutConcurrency")
      .withoutRemoves()
      .atomize()
      .toArray(),

    ...new ChangeSetBuilder(
      diff(current, next, { treatTypeChangeAsReplace: false }),
    )
      .withKey("ParallelImageEncodingLimit")
      .withoutRemoves()
      .atomize()
      .toArray(),

    ...new ChangeSetBuilder(
      diff(current, next, { treatTypeChangeAsReplace: false }),
    )
      .withKey("EnableMetrics")
      .withoutRemoves()
      .atomize()
      .toArray(),

    ...new ChangeSetBuilder(
      diff(current, next, { treatTypeChangeAsReplace: false }),
    )
      .withKey("InactiveSessionThreshold")
      .withoutRemoves()
      .atomize()
      .toArray(),

    ...new ChangeSetBuilder(
      diff(current, next, { treatTypeChangeAsReplace: false }),
    )
      .withKey("TrickplayOptions")
      .withoutRemoves()
      .atomize()
      .withoutRemoves()
      .toArray(),
  ])
    .unatomize()
    .toArray();

  if (
    next.PluginRepositories !== undefined &&
    !deepEqual(current.PluginRepositories, next.PluginRepositories)
  ) {
    patch.push({
      type: Operation.UPDATE,
      key: "PluginRepositories",
      value: next.PluginRepositories,
      oldValue: current.PluginRepositories,
    });
  }

  if (patch.length != 0) {
    const original: ServerConfigurationSchema = structuredClone(current);
    const updated: ServerConfigurationSchema = applyChangeset(
      current,
      patch,
    ) as ServerConfigurationSchema;
    if (deepEqual(updated, original)) {
      return undefined;
    }

    logger.info(JSON.stringify(patch));
    return updated;
  }

  return undefined;
}

export async function applySystem(
  client: JellyfinClient,
  updatedSchema: ServerConfigurationSchema | undefined,
): Promise<void> {
  if (!updatedSchema) return;

  await client.updateSystemConfiguration(updatedSchema);
}
