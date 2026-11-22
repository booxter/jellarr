import { logger } from "../lib/logger";
import type { JellyfinClient } from "../api/jellyfin.types";
import type {
  PluginConfig,
  PluginConfigList,
  PluginConfigurationConfig,
} from "../types/config/plugins";
import type {
  PluginInfoSchema,
  BasePluginConfigurationSchema,
} from "../types/schema/plugins";
import { ChangeSetBuilder } from "../lib/changeset";
import { applyChangeset, diff, type IChange } from "json-diff-ts";

function isPluginConfigurationMissingError(error: unknown): boolean {
  if (typeof error === "object" && error !== null && "response" in error) {
    const responseStatus = (
      error as {
        response?: { status?: number };
      }
    ).response?.status;
    if (responseStatus === 404) return true;
  }

  return error instanceof Error && /failed:\s*404$/.test(error.message);
}

function normalizePluginId(id: string): string {
  return id.replaceAll("-", "").toLowerCase();
}

function findInstalledPlugin(
  installed: PluginInfoSchema[],
  desired: PluginConfig,
): PluginInfoSchema | undefined {
  if (!desired.id) {
    return installed.find((plugin) => plugin.Name === desired.name);
  }

  const id = normalizePluginId(desired.id);
  return installed.find(
    (plugin) => plugin.Id && normalizePluginId(plugin.Id) === id,
  );
}

export function calculatePluginsToInstall(
  installedPlugins: PluginInfoSchema[],
  desired: PluginConfigList,
): PluginConfig[] | undefined {
  if (desired.length === 0) return undefined;

  const pluginsToInstall: PluginConfig[] = desired.filter(
    (plugin) => !findInstalledPlugin(installedPlugins, plugin),
  );

  pluginsToInstall.forEach((plugin: PluginConfig) => {
    logger.info(`Installing plugin: ${plugin.name}`);
  });

  return pluginsToInstall.length > 0 ? pluginsToInstall : undefined;
}

export async function installPlugins(
  client: JellyfinClient,
  plugins: PluginConfig[] | undefined,
): Promise<void> {
  if (!plugins) return;

  for (const plugin of plugins) {
    await client.installPackage(plugin.name, plugin.id);
  }
}

export function calculatePluginConfigurationDiff(
  current: BasePluginConfigurationSchema,
  desired: PluginConfigurationConfig,
): BasePluginConfigurationSchema | undefined {
  const patch: IChange[] = new ChangeSetBuilder(
    diff(current, desired as BasePluginConfigurationSchema),
  )
    .atomize()
    .withoutRemoves()
    .unatomize()
    .toArray();

  if (patch.length > 0) {
    return applyChangeset(current, patch) as BasePluginConfigurationSchema;
  }

  return undefined;
}

export async function getPluginConfigurationsToUpdate(
  client: Pick<JellyfinClient, "getPluginConfiguration">,
  installed: PluginInfoSchema[],
  desired: PluginConfigList,
): Promise<Map<string, BasePluginConfigurationSchema> | undefined> {
  const pluginConfigurationsToUpdate: Map<
    string,
    BasePluginConfigurationSchema
  > = new Map();

  for (const plugin of desired) {
    if (!plugin.configuration) continue;

    const id = findInstalledPlugin(installed, plugin)?.Id;
    if (!id) continue;

    let current: BasePluginConfigurationSchema;
    try {
      current = await client.getPluginConfiguration(id);
    } catch (error) {
      if (isPluginConfigurationMissingError(error)) continue;
      throw error;
    }

    const updated = calculatePluginConfigurationDiff(
      current,
      plugin.configuration,
    );
    if (updated) {
      logger.info(`Updating plugin configuration: ${plugin.name}`);
      pluginConfigurationsToUpdate.set(id, updated);
    }
  }

  return pluginConfigurationsToUpdate.size > 0
    ? pluginConfigurationsToUpdate
    : undefined;
}

export async function applyPluginConfigurations(
  client: JellyfinClient,
  configurations: Map<string, BasePluginConfigurationSchema> | undefined,
): Promise<void> {
  if (!configurations) return;

  for (const [pluginId, config] of configurations) {
    await client.updatePluginConfiguration(pluginId, config);
  }
}
