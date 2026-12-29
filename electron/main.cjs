const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");

const { BrowserController } = require("./browser/browser-controller.cjs");

let mainWindow = null;
let workspaceRoot = null;
let browserController = null;

const EXCLUDED = new Set([
  "node_modules",
  "dist",
  "build",
  ".git",
  ".next",
  ".nuxt",
  "coverage",
  "__pycache__",
  ".cache",
  "venv",
]);

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1000,
    minHeight: 650,
    backgroundColor: "#1e1f26",
    title: "Auralith",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Initialize browser controller for this window.
  browserController = new BrowserController(mainWindow);

  mainWindow.loadURL("http://localhost:3000");

  mainWindow.on("close", () => {
    browserController?.destroyAll();
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
    browserController = null;
  });
}

// -----------------------------------------
// WORKSPACE FUNCTIONS
// -----------------------------------------

function isInsideWorkspace(targetPath) {
  if (!workspaceRoot) return false;

  const relative = path.relative(
    workspaceRoot,
    path.resolve(targetPath)
  );

  return (
    relative === "" ||
    (!relative.startsWith("..") && !path.isAbsolute(relative))
  );
}

function readDirectory(targetPath) {
  if (!isInsideWorkspace(targetPath)) {
    throw new Error("Access denied.");
  }

  const items = fs.readdirSync(targetPath, {
    withFileTypes: true,
  });

  return items
    .filter((item) => {
      if (EXCLUDED.has(item.name)) return false;
      if (item.name.startsWith(".")) return false;

      return item.isDirectory() || item.isFile();
    })
    .map((item) => ({
      name: item.name,
      type: item.isDirectory() ? "folder" : "file",
      path: path.join(targetPath, item.name),
    }))
    .sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === "folder" ? -1 : 1;
      }

      return a.name.localeCompare(b.name);
    });
}

// Select workspace
ipcMain.handle("workspace:select", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openDirectory"],
    title: "Select Your Workspace",
  });

  if (result.canceled || !result.filePaths.length) {
    return null;
  }

  workspaceRoot = path.resolve(result.filePaths[0]);

  return {
    root: workspaceRoot,
    items: readDirectory(workspaceRoot),
  };
});

// Read directory
ipcMain.handle("workspace:read", (_, targetPath) => {
  return readDirectory(targetPath);
});

// Restore previous workspace
ipcMain.handle("workspace:restore", (_, savedPath) => {
  if (!savedPath || !fs.existsSync(savedPath)) {
    return null;
  }

  if (!fs.statSync(savedPath).isDirectory()) {
    return null;
  }

  workspaceRoot = path.resolve(savedPath);

  return {
    root: workspaceRoot,
    items: readDirectory(workspaceRoot),
  };
});

// -----------------------------------------
// BROWSER FUNCTIONS
// -----------------------------------------

function getBrowserController() {
  if (!browserController || !mainWindow || mainWindow.isDestroyed()) {
    throw new Error("Browser window is unavailable.");
  }

  return browserController;
}

// Open browser for an account
ipcMain.handle("browser:open", (_, profileId, initialUrl, bounds) => {
  return getBrowserController().create(
    profileId,
    initialUrl,
    bounds
  );
});

// Navigate to URL
ipcMain.handle("browser:navigate", (_, targetUrl) => {
  return getBrowserController().navigate(targetUrl);
});

// Browser back
ipcMain.handle("browser:back", () => {
  return getBrowserController().goBack();
});

// Browser forward
ipcMain.handle("browser:forward", () => {
  return getBrowserController().goForward();
});

// Reload browser
ipcMain.handle("browser:reload", () => {
  return getBrowserController().reload();
});

// Update browser position and size
ipcMain.handle("browser:set-bounds", (_, bounds) => {
  return getBrowserController().setBounds(bounds);
});

ipcMain.handle("browser:set-visible", (_, visible) =>
  getBrowserController().setVisible(visible)
);

// Close current browser view
ipcMain.handle("browser:close", () => {
  return getBrowserController().destroy();
});

// -----------------------------------------
// APPLICATION LIFECYCLE
// -----------------------------------------

app.whenReady().then(() => {
  ipcMain.handle("app:get-version", () => app.getVersion());

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});