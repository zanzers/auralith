const {
  WebContentsView,
  validateProfileId,
  validateUrl,
  validateBounds,
} = require("./browser-functions.cjs");

class BrowserController {
  constructor(mainWindow) {
    this.mainWindow = mainWindow;
    this.activeView = null;
    this.activeProfileId = null;
  }

  create(profileId, initialUrl, bounds) {
    validateProfileId(profileId);

    if (this.mainWindow.isDestroyed()) {
      throw new Error("Main window is unavailable.");
    }

    const url = validateUrl(initialUrl);
    const viewBounds = validateBounds(bounds);

    // Remove previously displayed browser.
    this.destroy();

    const view = new WebContentsView({
      webPreferences: {
        partition: `persist:auralith-${profileId}`,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    view.setBounds(viewBounds);

    view.webContents.setWindowOpenHandler(() => ({
      action: "deny",
    }));

    view.webContents.on("will-navigate", (event, targetUrl) => {
      try {
        validateUrl(targetUrl);
      } catch {
        event.preventDefault();
      }
    });

    this.mainWindow.contentView.addChildView(view);

    this.activeView = view;
    this.activeProfileId = profileId;

    view.webContents.loadURL(url).catch((error) => {
      console.error("Browser navigation failed:", error.message);
    });

    return { profileId, url };
  }

  getView() {
    if (!this.activeView || this.activeView.webContents.isDestroyed()) {
      throw new Error("No browser is currently open.");
    }

    return this.activeView;
  }

  navigate(targetUrl) {
    return this.getView().webContents.loadURL(validateUrl(targetUrl));
  }

  reload() {
    this.getView().webContents.reload();
  }

  setBounds(bounds) {
    if (!this.activeView || this.activeView.webContents.isDestroyed()) {
      return;
    }

    this.activeView.setBounds(validateBounds(bounds));
  }

  // NEW: Show or hide browser without destroying its session.
  setVisible(visible) {
    if (!this.activeView || this.activeView.webContents.isDestroyed()) {
      return;
    }

    this.activeView.setVisible(Boolean(visible));
  }

  destroy() {
    if (!this.activeView) return;

    const view = this.activeView;

    this.activeView = null;
    this.activeProfileId = null;

    if (!this.mainWindow.isDestroyed()) {
      this.mainWindow.contentView.removeChildView(view);
    }

    if (!view.webContents.isDestroyed()) {
      view.webContents.close();
    }
  }

  destroyAll() {
    this.destroy();
  }
}

module.exports = {
  BrowserController,
};