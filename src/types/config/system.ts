import { z } from "zod";

export const PluginRepositoryConfigType: z.ZodObject<{
  name: z.ZodString;
  url: z.ZodURL;
  enabled: z.ZodBoolean;
}> = z.object({
  name: z.string().min(1, "Plugin repository name cannot be empty"),
  url: z.url({ message: "Plugin repository URL must be a valid URL" }),
  enabled: z.boolean(),
});

export type PluginRepositoryConfig = z.infer<typeof PluginRepositoryConfigType>;

export const TrickplayOptionsConfigType: z.ZodObject<{
  enableHwAcceleration: z.ZodOptional<z.ZodBoolean>;
  enableHwEncoding: z.ZodOptional<z.ZodBoolean>;
  processThreads: z.ZodOptional<z.ZodNumber>;
}> = z.object({
  enableHwAcceleration: z.boolean().optional(),
  enableHwEncoding: z.boolean().optional(),
  processThreads: z.number().int().positive().optional(),
});

export type TrickplayOptionsConfig = z.infer<typeof TrickplayOptionsConfigType>;

export const SystemConfigType: z.ZodObject<{
  serverName: z.ZodOptional<z.ZodString>;
  libraryScanFanoutConcurrency: z.ZodOptional<z.ZodNumber>;
  parallelImageEncodingLimit: z.ZodOptional<z.ZodNumber>;
  enableMetrics: z.ZodOptional<z.ZodBoolean>;
  inactiveSessionThreshold: z.ZodOptional<z.ZodNumber>;
  pluginRepositories: z.ZodOptional<
    z.ZodArray<typeof PluginRepositoryConfigType>
  >;
  trickplayOptions: z.ZodOptional<typeof TrickplayOptionsConfigType>;
}> = z
  .object({
    serverName: z.string().min(1).optional(),
    libraryScanFanoutConcurrency: z.number().int().optional(),
    parallelImageEncodingLimit: z.number().int().optional(),
    enableMetrics: z.boolean().optional(),
    inactiveSessionThreshold: z.number().int().nonnegative().optional(),
    pluginRepositories: z.array(PluginRepositoryConfigType).optional(),
    trickplayOptions: TrickplayOptionsConfigType.optional(),
  })
  .strict();

export type SystemConfig = z.infer<typeof SystemConfigType>;
