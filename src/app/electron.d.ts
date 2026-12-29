interface Window {
  auralith: {

    selectWorkspace: () => Promise<WorkspaceResult | null>;
    readDirectory: (targetPath: string) => Promise<WorkspaceItem[]>;
    restoreWorkspace: (savedPath: string) => Promise<WorkspaceResult | null>;
    setBrowserVisible: (visible: boolean) => Promise<void>;
    getVersion: () => Promise<string>;


    openBrowser: (
      profileId: string,
      initialUrl: string,
      bounds: BrowserBounds
    ) => Promise<{ profileId: string; url: string }>;

    navigateBrowser: (targetUrl: string) => Promise<void>;
    browserBack: () => Promise<void>;
    browserForward: () => Promise<void>;
    reloadBrowser: () => Promise<void>;
    setBrowserBounds: (bounds: BrowserBounds) => Promise<void>;
    closeBrowser: () => Promise<void>;
  };
}

interface BrowserBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}