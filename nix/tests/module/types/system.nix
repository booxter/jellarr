{
  lib,
  assertEq,
  assertThrows,
  ...
}: let
  types = import ../../../module/types {inherit lib;};
  inherit (types.system) mkSystemConfig;

  nullConfig = {
    serverName = null;
    libraryScanFanoutConcurrency = null;
    parallelImageEncodingLimit = null;
    enableMetrics = null;
    inactiveSessionThreshold = null;
    pluginRepositories = null;
    trickplayOptions = null;
  };
in [
  (assertEq "empty config" (mkSystemConfig nullConfig) {})

  (assertEq "serverName only" (mkSystemConfig (nullConfig // {serverName = "MyServer";})) {
    serverName = "MyServer";
  })

  (assertEq "enableMetrics true" (mkSystemConfig (nullConfig // {enableMetrics = true;})) {
    enableMetrics = true;
  })

  (assertEq "enableMetrics false" (mkSystemConfig (nullConfig // {enableMetrics = false;})) {
    enableMetrics = false;
  })

  (assertEq "paused session timeout" (mkSystemConfig (nullConfig // {inactiveSessionThreshold = 60;})) {
    inactiveSessionThreshold = 60;
  })

  (assertEq "disabled paused session timeout" (mkSystemConfig (nullConfig // {inactiveSessionThreshold = 0;})) {
    inactiveSessionThreshold = 0;
  })

  (assertEq "libraryScanFanoutConcurrency only" (mkSystemConfig (nullConfig // {libraryScanFanoutConcurrency = 0;})) {
    libraryScanFanoutConcurrency = 0;
  })

  (assertEq "parallelImageEncodingLimit only" (mkSystemConfig (nullConfig // {parallelImageEncodingLimit = 2;})) {
    parallelImageEncodingLimit = 2;
  })

  (assertEq "full config" (mkSystemConfig {
      libraryScanFanoutConcurrency = 4;
      parallelImageEncodingLimit = 2;
      enableMetrics = true;
      pluginRepositories = [
        {
          name = "Jellyfin Official";
          url = "https://repo.jellyfin.org/releases/plugin/manifest.json";
          enabled = true;
        }
      ];
      trickplayOptions = {
        enableHwAcceleration = true;
        enableHwEncoding = false;
        processThreads = 2;
      };
    }) {
      libraryScanFanoutConcurrency = 4;
      parallelImageEncodingLimit = 2;
      enableMetrics = true;
      pluginRepositories = [
        {
          name = "Jellyfin Official";
          url = "https://repo.jellyfin.org/releases/plugin/manifest.json";
          enabled = true;
        }
      ];
      trickplayOptions = {
        enableHwAcceleration = true;
        enableHwEncoding = false;
        processThreads = 2;
      };
    })

  (assertEq "valid plugin repository" (mkSystemConfig (nullConfig
    // {
      pluginRepositories = [
        {
          name = "Test Repository";
          url = "https://example.com/manifest.json";
          enabled = true;
        }
      ];
    })) {
    pluginRepositories = [
      {
        name = "Test Repository";
        url = "https://example.com/manifest.json";
        enabled = true;
      }
    ];
  })

  (assertEq "multiple plugin repositories" (mkSystemConfig (nullConfig
    // {
      pluginRepositories = [
        {
          name = "Repo1";
          url = "https://example1.com";
          enabled = true;
        }
        {
          name = "Repo2";
          url = "https://example2.com";
          enabled = false;
        }
      ];
    })) {
    pluginRepositories = [
      {
        name = "Repo1";
        url = "https://example1.com";
        enabled = true;
      }
      {
        name = "Repo2";
        url = "https://example2.com";
        enabled = false;
      }
    ];
  })

  (assertThrows "reject empty repo name" (mkSystemConfig (nullConfig
    // {
      pluginRepositories = [
        {
          name = "";
          url = "https://example.com";
          enabled = true;
        }
      ];
    })))

  (assertEq "empty trickplay options" (mkSystemConfig (nullConfig
    // {
      trickplayOptions = {
        enableHwAcceleration = null;
        enableHwEncoding = null;
      };
    })) {
    trickplayOptions = {};
  })

  (assertEq "trickplay enableHwAcceleration only" (mkSystemConfig (nullConfig
    // {
      trickplayOptions = {
        enableHwAcceleration = true;
        enableHwEncoding = null;
      };
    })) {
    trickplayOptions = {enableHwAcceleration = true;};
  })

  (assertEq "trickplay enableHwEncoding only" (mkSystemConfig (nullConfig
    // {
      trickplayOptions = {
        enableHwAcceleration = null;
        enableHwEncoding = false;
      };
    })) {
    trickplayOptions = {enableHwEncoding = false;};
  })

  (assertEq "trickplay both options" (mkSystemConfig (nullConfig
    // {
      trickplayOptions = {
        enableHwAcceleration = false;
        enableHwEncoding = true;
      };
    })) {
    trickplayOptions = {
      enableHwAcceleration = false;
      enableHwEncoding = true;
    };
  })

  (assertEq "trickplay processThreads only" (mkSystemConfig (nullConfig
    // {
      trickplayOptions = {
        enableHwAcceleration = null;
        enableHwEncoding = null;
        processThreads = 3;
      };
    })) {
    trickplayOptions = {processThreads = 3;};
  })
]
