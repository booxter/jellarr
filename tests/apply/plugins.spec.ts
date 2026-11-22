import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import {
  calculatePluginsToInstall,
  calculatePluginConfigurationDiff,
  getPluginConfigurationsToUpdate,
  applyPluginConfigurations,
} from "../../src/apply/plugins";
import type { JellyfinClient } from "../../src/api/jellyfin.types";
import type {
  PluginConfig,
  PluginConfigList,
  PluginConfigurationConfig,
} from "../../src/types/config/plugins";
import type {
  PluginInfoSchema,
  BasePluginConfigurationSchema,
} from "../../src/types/schema/plugins";

vi.mock("../../src/lib/logger", () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

describe("calculatePluginsToInstall", () => {
  const installedPlugins: PluginInfoSchema[] = [
    {
      Name: "Trakt",
      Version: "26.0.0",
      Id: "plugin-1-id",
      Status: "Active",
    } as PluginInfoSchema,
    {
      Name: "Playback Reporting",
      Version: "10.0.0",
      Id: "plugin-2-id",
      Status: "Active",
    } as PluginInfoSchema,
  ];

  it("should return undefined when no plugins desired", () => {
    // Arrange
    const config: PluginConfigList = [];

    // Act
    const result: PluginConfig[] | undefined = calculatePluginsToInstall(
      installedPlugins,
      config,
    );

    // Assert
    expect(result).toBeUndefined();
  });

  it("should return undefined when all desired plugins already installed", () => {
    // Arrange
    const config: PluginConfigList = [
      { name: "Trakt" },
      { name: "Playback Reporting" },
    ];

    // Act
    const result: PluginConfig[] | undefined = calculatePluginsToInstall(
      installedPlugins,
      config,
    );

    // Assert
    expect(result).toBeUndefined();
  });

  it("should return plugins to install when new plugins desired", () => {
    // Arrange
    const config: PluginConfigList = [{ name: "Trakt" }, { name: "Fanart" }];

    // Act
    const result: PluginConfig[] | undefined = calculatePluginsToInstall(
      installedPlugins,
      config,
    );

    // Assert
    expect(result).toBeDefined();
    expect(result).toHaveLength(1);
    expect(result?.[0]).toEqual({ name: "Fanart" });
  });

  it("should return multiple plugins when multiple new plugins desired", () => {
    // Arrange
    const config: PluginConfigList = [
      { name: "Fanart" },
      { name: "TMDb Box Sets" },
    ];

    // Act
    const result: PluginConfig[] | undefined = calculatePluginsToInstall(
      installedPlugins,
      config,
    );

    // Assert
    expect(result).toBeDefined();
    expect(result).toHaveLength(2);
    expect(result?.[0]).toEqual({ name: "Fanart" });
    expect(result?.[1]).toEqual({ name: "TMDb Box Sets" });
  });

  it("should handle mixed existing and new plugins", () => {
    // Arrange
    const config: PluginConfigList = [
      { name: "Trakt" },
      { name: "Fanart" },
      { name: "Playback Reporting" },
      { name: "TMDb Box Sets" },
    ];

    // Act
    const result: PluginConfig[] | undefined = calculatePluginsToInstall(
      installedPlugins,
      config,
    );

    // Assert
    expect(result).toBeDefined();
    expect(result).toHaveLength(2);
    expect(result?.[0]).toEqual({ name: "Fanart" });
    expect(result?.[1]).toEqual({ name: "TMDb Box Sets" });
  });

  it("should handle empty installed plugins list", () => {
    // Arrange
    const config: PluginConfigList = [{ name: "Trakt" }];

    // Act
    const result: PluginConfig[] | undefined = calculatePluginsToInstall(
      [],
      config,
    );

    // Assert
    expect(result).toBeDefined();
    expect(result).toHaveLength(1);
    expect(result?.[0]).toEqual({ name: "Trakt" });
  });

  it("should handle order-independent comparison", () => {
    // Arrange
    const config: PluginConfigList = [
      { name: "Playback Reporting" },
      { name: "Trakt" },
    ];

    // Act
    const result: PluginConfig[] | undefined = calculatePluginsToInstall(
      installedPlugins,
      config,
    );

    // Assert
    expect(result).toBeUndefined();
  });

  it("should handle undefined plugin names in installed plugins", () => {
    // Arrange
    const installedWithUndefined: PluginInfoSchema[] = [
      {
        Name: undefined,
        Id: "plugin-1-id",
      } as PluginInfoSchema,
      {
        Name: "Trakt",
        Id: "plugin-2-id",
      } as PluginInfoSchema,
    ];

    const config: PluginConfigList = [{ name: "Trakt" }];

    // Act
    const result: PluginConfig[] | undefined = calculatePluginsToInstall(
      installedWithUndefined,
      config,
    );

    // Assert
    expect(result).toBeUndefined();
  });

  it("should be case-sensitive when matching plugin names", () => {
    // Arrange
    const config: PluginConfigList = [{ name: "trakt" }];

    // Act
    const result: PluginConfig[] | undefined = calculatePluginsToInstall(
      installedPlugins,
      config,
    );

    // Assert
    expect(result).toBeDefined();
    expect(result).toHaveLength(1);
    expect(result?.[0]).toEqual({ name: "trakt" });
  });

  it("recognizes an installed plugin with the same ID and a different name", () => {
    const installed = [
      { Name: "LanguageTags", Id: "e6ee25c2d12c4382a48c66ee9c1c33cb" },
    ];
    const desired = [
      {
        name: "Language Tags",
        id: "E6EE25C2-D12C-4382-A48C-66EE9C1C33CB",
      },
    ];

    expect(calculatePluginsToInstall(installed, desired)).toBeUndefined();
  });
});

describe("calculatePluginConfigurationDiff", () => {
  it("should return undefined when no changes", () => {
    // Arrange
    const current: BasePluginConfigurationSchema = {
      TraktUsers: [{ ExtraLogging: false }],
    } as unknown as BasePluginConfigurationSchema;
    const desired: PluginConfigurationConfig = {
      TraktUsers: [{ ExtraLogging: false }],
    };

    // Act
    const result: BasePluginConfigurationSchema | undefined =
      calculatePluginConfigurationDiff(current, desired);

    // Assert
    expect(result).toBeUndefined();
  });

  it("should return updated schema when field changes", () => {
    // Arrange
    const current: BasePluginConfigurationSchema = {
      TraktUsers: [{ ExtraLogging: false }],
    } as unknown as BasePluginConfigurationSchema;
    const desired: PluginConfigurationConfig = {
      TraktUsers: [{ ExtraLogging: true }],
    };

    // Act
    const result: BasePluginConfigurationSchema | undefined =
      calculatePluginConfigurationDiff(current, desired);

    // Assert
    expect(result).toBeDefined();
    expect((result as unknown as Record<string, unknown>).TraktUsers).toEqual([
      { ExtraLogging: true },
    ]);
  });

  it("should preserve existing fields not in desired", () => {
    // Arrange
    const current: BasePluginConfigurationSchema = {
      TraktUsers: [{ ExtraLogging: false }],
      OtherField: "preserved",
    } as unknown as BasePluginConfigurationSchema;
    const desired: PluginConfigurationConfig = {
      TraktUsers: [{ ExtraLogging: true }],
    };

    // Act
    const result: BasePluginConfigurationSchema | undefined =
      calculatePluginConfigurationDiff(current, desired);

    // Assert
    expect(result).toBeDefined();
    const resultRecord: Record<string, unknown> = result as unknown as Record<
      string,
      unknown
    >;
    expect(resultRecord.TraktUsers).toEqual([{ ExtraLogging: true }]);
    expect(resultRecord.OtherField).toBe("preserved");
  });

  it("should add new fields from desired", () => {
    // Arrange
    const current: BasePluginConfigurationSchema = {
      ExistingField: "value",
    } as unknown as BasePluginConfigurationSchema;
    const desired: PluginConfigurationConfig = {
      NewField: "new value",
    };

    // Act
    const result: BasePluginConfigurationSchema | undefined =
      calculatePluginConfigurationDiff(current, desired);

    // Assert
    expect(result).toBeDefined();
    const resultRecord: Record<string, unknown> = result as unknown as Record<
      string,
      unknown
    >;
    expect(resultRecord.ExistingField).toBe("value");
    expect(resultRecord.NewField).toBe("new value");
  });

  it("should handle nested object changes", () => {
    // Arrange
    const current: BasePluginConfigurationSchema = {
      Settings: { Option1: true, Option2: false },
    } as unknown as BasePluginConfigurationSchema;
    const desired: PluginConfigurationConfig = {
      Settings: { Option1: false },
    };

    // Act
    const result: BasePluginConfigurationSchema | undefined =
      calculatePluginConfigurationDiff(current, desired);

    // Assert
    expect(result).toBeDefined();
    const resultRecord: Record<
      string,
      Record<string, boolean>
    > = result as unknown as Record<string, Record<string, boolean>>;
    expect(resultRecord.Settings.Option1).toBe(false);
    expect(resultRecord.Settings.Option2).toBe(false);
  });
});

describe("getPluginConfigurationsToUpdate", () => {
  const trakt = { name: "Trakt", configuration: { ExtraLogging: true } };
  const installedTrakt = { Name: "Trakt", Id: "trakt-id" };

  it("updates plugins identified by ID or name", async () => {
    const installedLanguageTags = {
      Name: "LanguageTags",
      Id: "e6ee25c2d12c4382a48c66ee9c1c33cb",
    };
    const desiredLanguageTags = {
      name: "Language Tags",
      id: "e6ee25c2-d12c-4382-a48c-66ee9c1c33cb",
      configuration: { SynchronousRefresh: true },
    };
    const configurations = new Map<string, BasePluginConfigurationSchema>([
      [
        installedLanguageTags.Id,
        {
          SynchronousRefresh: false,
        } as unknown as BasePluginConfigurationSchema,
      ],
      [
        installedTrakt.Id,
        { ExtraLogging: false } as unknown as BasePluginConfigurationSchema,
      ],
    ]);
    const client = {
      async getPluginConfiguration(id: string) {
        const configuration = configurations.get(id);
        if (!configuration) throw new Error(`Unknown plugin: ${id}`);
        return configuration;
      },
    };

    const updates = await getPluginConfigurationsToUpdate(
      client,
      [installedLanguageTags, installedTrakt],
      [desiredLanguageTags, trakt],
    );

    expect(updates).toEqual(
      new Map([
        [installedLanguageTags.Id, { SynchronousRefresh: true }],
        [installedTrakt.Id, { ExtraLogging: true }],
      ]),
    );
  });

  it("skips configuration that is already up to date", async () => {
    const client = {
      async getPluginConfiguration() {
        return trakt.configuration as unknown as BasePluginConfigurationSchema;
      },
    };

    await expect(
      getPluginConfigurationsToUpdate(client, [installedTrakt], [trakt]),
    ).resolves.toBeUndefined();
  });

  it("skips plugins whose configuration endpoint returns 404", async () => {
    const client = {
      async getPluginConfiguration() {
        throw new Error("GET /Plugins/trakt-id/Configuration failed: 404");
      },
    };

    await expect(
      getPluginConfigurationsToUpdate(client, [installedTrakt], [trakt]),
    ).resolves.toBeUndefined();
  });

  it("reports other configuration errors", async () => {
    const error = new Error("GET /Plugins/trakt-id/Configuration failed: 500");
    const client = {
      async getPluginConfiguration() {
        throw error;
      },
    };

    await expect(
      getPluginConfigurationsToUpdate(client, [installedTrakt], [trakt]),
    ).rejects.toThrow(error);
  });
});

describe("applyPluginConfigurations", () => {
  let mockClient: JellyfinClient;
  let updatePluginConfigurationSpy: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    updatePluginConfigurationSpy = vi.fn();
    mockClient = {
      updatePluginConfiguration: updatePluginConfigurationSpy,
    } as unknown as JellyfinClient;
  });

  it("should do nothing when configurations is undefined", async () => {
    // Act
    await applyPluginConfigurations(mockClient, undefined);

    // Assert
    expect(updatePluginConfigurationSpy).not.toHaveBeenCalled();
  });

  it("should update single plugin configuration", async () => {
    // Arrange
    const config: BasePluginConfigurationSchema = {
      TraktUsers: [{ ExtraLogging: true }],
    } as unknown as BasePluginConfigurationSchema;
    const configurations: Map<string, BasePluginConfigurationSchema> = new Map([
      ["trakt-id", config],
    ]);
    updatePluginConfigurationSpy.mockResolvedValue(undefined);

    // Act
    await applyPluginConfigurations(mockClient, configurations);

    // Assert
    expect(updatePluginConfigurationSpy).toHaveBeenCalledTimes(1);
    expect(updatePluginConfigurationSpy).toHaveBeenCalledWith(
      "trakt-id",
      config,
    );
  });

  it("should update multiple plugin configurations", async () => {
    // Arrange
    const traktConfig: BasePluginConfigurationSchema = {
      TraktUsers: [{ ExtraLogging: true }],
    } as unknown as BasePluginConfigurationSchema;
    const fanartConfig: BasePluginConfigurationSchema = {
      EnableImages: true,
    } as unknown as BasePluginConfigurationSchema;
    const configurations: Map<string, BasePluginConfigurationSchema> = new Map([
      ["trakt-id", traktConfig],
      ["fanart-id", fanartConfig],
    ]);
    updatePluginConfigurationSpy.mockResolvedValue(undefined);

    // Act
    await applyPluginConfigurations(mockClient, configurations);

    // Assert
    expect(updatePluginConfigurationSpy).toHaveBeenCalledTimes(2);
    expect(updatePluginConfigurationSpy).toHaveBeenCalledWith(
      "trakt-id",
      traktConfig,
    );
    expect(updatePluginConfigurationSpy).toHaveBeenCalledWith(
      "fanart-id",
      fanartConfig,
    );
  });

  it("should handle empty map", async () => {
    // Arrange
    const configurations: Map<string, BasePluginConfigurationSchema> =
      new Map();

    // Act
    await applyPluginConfigurations(mockClient, configurations);

    // Assert
    expect(updatePluginConfigurationSpy).not.toHaveBeenCalled();
  });
});
