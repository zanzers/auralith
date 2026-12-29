"use client";
import { useEffect, useRef, useState } from "react";
import {Folder,File,ChevronRight,ChevronDown,Search,GitBranch,Settings,Plus,MoreHorizontal,Code2,Hash,Globe,UserCircle,RotateCw,ExternalLink,X } from "lucide-react";



interface WorkspaceItem {
  name: string;
  path: string;
  type: "file" | "folder";
}

interface BrowserProfile {
  id: string;
  name: string;
}

export default function App() {
  // -------------------------------------
  // WORKSPACE
  // -------------------------------------

  const [workspace, setWorkspace] = useState<string | null>(null);
  const [currentPath, setCurrentPath] = useState<string | null>(null);
  const [items, setItems] = useState<WorkspaceItem[]>([]);
  const [, setHistory] = useState<string[]>([]);
  

  // -------------------------------------
  // BROWSER
  // -------------------------------------

  const [activeTool, setActiveTool] = useState<"explorer" | "browser">("explorer");


  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [browserUrl, setBrowserUrl] = useState("https://google.com");
  const [browserLoading, setBrowserLoading] = useState(false);
  const [browserError, setBrowserError] = useState("");
  const [addProfileDialogOpen, setAddProfileDialogOpen] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");

  const browserContainerRef = useRef<HTMLDivElement>(null);
  const [browserReady, setBrowserReady] = useState(false);

  // -------------------------------------
  // LOAD ACCOUNTS
  // -------------------------------------

  const [profiles, setProfiles] = useState<BrowserProfile[]>(() => {
    if (typeof window === "undefined") return [];

    try {
      const savedProfiles = localStorage.getItem("auralith-profiles");
      return savedProfiles ? JSON.parse(savedProfiles) : [];
    } catch {
      console.error("Could not load browser profiles.");
      return [];
    }
  });

  const [activeProfile, setActiveProfile] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;

    try {
      const savedProfiles = localStorage.getItem("auralith-profiles");
      const parsed: BrowserProfile[] = savedProfiles
        ? JSON.parse(savedProfiles)
        : [];

      return parsed[0]?.id ?? null;
    } catch {
      return null;
    }
  });

  useEffect(() => {

    if(activeTool !== "browser" || !activeProfile) return;

    const cancelled = { current: false };

    const frame = requestAnimationFrame(async () => {

      const container = browserContainerRef.current;

        if(!container) return;

        const bounds = container.getBoundingClientRect();

        if(bounds.width <= 0 || bounds.height <= 0 ) return;

        setBrowserLoading(true);
        setBrowserReady(false);

        try{
          await window.auralith.openBrowser(
            activeProfile, 
            "https://google.com",
            {
              x: Math.round(bounds.x),
              y: Math.round(bounds.y),
              width: Math.round(bounds.width),
              height: Math.round(bounds.height),
            }
          );

          if(cancelled.current) return;

          cancelled.current = true;

          setBrowserUrl("https://google.com");
          setBrowserReady(true);
          setBrowserError("");
        } catch (error){
          setBrowserError( error instanceof Error ? error.message : "Could not open browser.");
        } finally {
          setBrowserLoading(false);
        }

      });

      return () => cancelAnimationFrame(frame);
  }, [activeTool, activeProfile, browserReady])


  useEffect(() => {
    window.auralith
        .setBrowserVisible(
          activeTool == "browser" && browserReady && !addProfileDialogOpen
        )
        .catch(console.error);
  }, [activeTool, browserReady, addProfileDialogOpen]);

  // -------------------------------------
  // SAVE ACCOUNTS
  // -------------------------------------

  useEffect(() => {
    localStorage.setItem("auralith-profiles", JSON.stringify(profiles));
  }, [profiles]);

  // -------------------------------------
  // WORKSPACE FUNCTIONS
  // -------------------------------------

  async function selectWorkspace() {
    const result = await window.auralith.selectWorkspace();

    if (!result) return;

    setWorkspace(result.root);
    setCurrentPath(result.root);
    setItems(result.items);
    setHistory([]);
  }

  async function openFolder(item: WorkspaceItem) {
    if (item.type !== "folder") return;

    const result = await window.auralith.readDirectory(item.path);

    setHistory((previous) =>
      currentPath ? [...previous, currentPath] : previous
    );

    setCurrentPath(item.path);
    setItems(result);
  }

  async function navigateTo(targetPath: string, index: number) {
    const result = await window.auralith.readDirectory(targetPath);

    setCurrentPath(targetPath);
    setItems(result);

    setHistory((previous) => previous.slice(0, index));
  }

  // -------------------------------------
  // BROWSER ACCOUNT FUNCTIONS


  function addProfile() {
    const name = newProfileName.trim();

    if (!name) return;

    const profile: BrowserProfile = {
      id: crypto.randomUUID().replace(/-/g, ""),
      name: name.trim(),
    };

    setProfiles((previous) => [...previous, profile]);
    setActiveProfile(profile.id);
    setBrowserError("");

    setNewProfileName("");
    setAddProfileDialogOpen(false);
    setActiveTool("browser");
    setProfileMenuOpen(false);
  }

  async function switchProfile(profileId: string) {
    setActiveProfile(profileId);
    setActiveTool("browser");
    setProfileMenuOpen(false);
    setBrowserError("");
    setBrowserLoading(true);
    setBrowserReady(false);
  }

  

  // =================== = BROWSER NAVIGATION


  async function navigateBrowser() {

    const name = newProfileName.trim();

    if(!name) return;

    const profile: BrowserProfile = {
      id: crypto.randomUUID().replace(/-/g, ""),
      name,
    }

    setProfiles((previous) => [...previous, profile]);
    setActiveProfile(profile.id);
    setBrowserError("");

    setNewProfileName("");
    setAddProfileDialogOpen(false);
    setActiveTool("browser");
    setProfileMenuOpen(false);
  }

  function openBrowser() {
    setActiveTool("browser");

    if (!activeProfile) {
      setProfileMenuOpen(true);
      return;
    }

    setBrowserError("");
  }

  // -------------------------------------
  // BROWSER RESIZING
  // -------------------------------------

  useEffect(() => {
    if (activeTool !== "browser" || !activeProfile || !browserReady) return;

    const container = browserContainerRef.current;

    if (!container) return;

    let frame = 0;

    const updateBounds = () => {
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        const bounds = container.getBoundingClientRect();

        window.auralith
          .setBrowserBounds({
            x: Math.round(bounds.x),
            y: Math.round(bounds.y),
            width: Math.round(bounds.width),
            height: Math.round(bounds.height),
          })
          .catch(() => {
            // Browser may not have been created yet.
          });
      });
    };

    const observer = new ResizeObserver(updateBounds);

    observer.observe(container);
    updateBounds();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [activeTool, activeProfile, browserReady]);

  // -------------------------------------
  // BREADCRUMBS
  // -------------------------------------

  const breadcrumbs = currentPath
    ? currentPath.split(/[\\/]/).filter(Boolean)
    : [];



  return (
    <div className="app">

      {/* ACTIVITY BAR */}

      <aside className="activity-bar">

        <div className="brand">
          <div className="brand-mark">A</div>
        </div>

        {/* ACCOUNT SWITCHER */}

        <div style={{ position: "relative" }}>

          <button className="activity" title="Browser accounts" onClick={() => setProfileMenuOpen((open) => !open)}>
            <UserCircle size={25} />
          </button>

          {profileMenuOpen && (
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 55,
                width: 230,
                padding: 10,
                background: "#252630",
                border: "1px solid #393a46",
                borderRadius: 8,
                zIndex: 1000,
                boxShadow: "0 8px 25px rgba(0,0,0,.4)",
              }}
            >

              <div
                style={{
                  padding: "8px 10px",
                  fontSize: 12,
                  color: "#999",
                }}
              >
                BROWSER ACCOUNTS
              </div>

              {profiles.map((profile) => (
                <button
                  key={profile.id}
                  onClick={() => switchProfile(profile.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    width: "100%",
                    padding: 10,
                    border: "none",
                    borderRadius: 5,
                    background:
                      activeProfile === profile.id
                        ? "#363746"
                        : "transparent",
                    color: "#eee",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <UserCircle size={18} />

                  <span>{profile.name}</span>
                </button>
              ))}

              <div
                style={{
                  height: 1,
                  background: "#393a46",
                  margin: "8px 0",
                }}
              />

              <button
                onClick={() => {
                  setNewProfileName("");
                  setAddProfileDialogOpen(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  width: "100%",
                  padding: 10,
                  border: "none",
                  background: "transparent",
                  color: "#ddd",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <Plus size={18} />
                Add account
              </button>

              <button
                onClick={() => setProfileMenuOpen(false)}
                style={{
                  width: "100%",
                  padding: 8,
                  border: "none",
                  background: "transparent",
                  color: "#888",
                  cursor: "pointer",
                }}
              >
                Close
              </button>

            </div>
          )}

        </div>

        {/* EXPLORER */}

        <button
          className={`activity ${activeTool === "explorer" ? "active" : ""}`}
          title="Explorer"
          onClick={() => setActiveTool("explorer")}
        >
          <Folder size={25} />
        </button>

        {/* BROWSER */}

        <button
          className={`activity ${activeTool === "browser" ? "active" : ""}`}
          title="Browser"
          onClick={openBrowser}
        >
          <Globe size={24} />
        </button>

        <button className="activity">
          <Search size={24} />
        </button>

        <button className="activity">
          <GitBranch size={24} />
        </button>

        <div className="activity-bottom">
          <button className="activity">
            <Settings size={23} />
          </button>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        {/* EXPLORER PANEL */}

        <section className="explorer">

          <header className="explorer-header">

            <h2>Explorer</h2>

            <div className="header-actions">

              <button
                title="Select workspace"
                onClick={selectWorkspace}
              >
                <Plus size={23} />
              </button>

              <button title="More options">
                <MoreHorizontal size={23} />
              </button>

            </div>

          </header>

          {!workspace ? (

            <div className="empty-state">

              <Folder size={42} />

              <h3>Welcome to Auralith</h3>

              <p>Select your main workspace folder.</p>

              <button
                className="primary-button"
                onClick={selectWorkspace}
              >
                Open Workspace
              </button>

            </div>

          ) : (

            <div className="file-explorer">

              <div
                className="workspace-root"
                onClick={() => navigateTo(workspace, 0)}
              >
                <ChevronDown size={17} />

                <Folder size={20} />

                <span>
                  {workspace.split(/[\\/]/).filter(Boolean).pop()}
                </span>

              </div>

              {items.map((item) => (

                <div
                  key={item.path}
                  className="file-item"
                  onClick={() => openFolder(item)}
                >

                  {item.type === "folder" ? (
                    <Folder size={19} className="folder-icon" />
                  ) : (
                    getFileIcon(item.name)
                  )}

                  <span>{item.name}</span>

                  {item.type === "folder" && (
                    <ChevronRight size={16} className="item-arrow" />
                  )}

                </div>

              ))}

              {!items.length && (
                <div className="empty-folder">
                  This folder is empty.
                </div>
              )}

            </div>

          )}

        </section>

        {/* EDITOR AREA */}

        <section className="editor-area">

          {activeTool === "explorer" ? (

            <>

              <header className="editor-header">

                <div className="breadcrumbs">

                  {breadcrumbs.map((part, index) => (

                    <span key={index}>

                      {index > 0 && <ChevronRight size={14} />}

                      <button
                        onClick={() => {

                          const target = breadcrumbs
                            .slice(0, index + 1)
                            .join("\\");

                          if (index === 0 && !/^[A-Za-z]:$/.test(part)) {
                            return;
                          }

                          const fullPath =
                            index === 0 ? part + "\\" : target;

                          navigateTo(fullPath, 0);

                        }}
                      >
                        {part}
                      </button>

                    </span>

                  ))}

                </div>

              </header>

              <div className="welcome-panel">

                <div className="welcome-logo">A</div>

                <h1>Auralith</h1>

                <p>Your projects. Your files. One workspace.</p>

              </div>

            </>

          ) : (

            <>

              {/* BROWSER HEADER */}

              <header
                className="editor-header"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "0 16px",
                }}
              >


                <button className="browser-control" title="Reload" onClick={() => window.auralith.reloadBrowser()}>
                  <RotateCw size={17} />
                </button>

                <form onSubmit={(event) => {
                    event.preventDefault();
                    navigateBrowser();
                  }}
                  style={{
                    display: "flex",
                    flex: 1,
                    minWidth: 0,
                  }}
                >

                  <input
                    value={browserUrl}
                    onChange={(event) =>
                      setBrowserUrl(event.target.value)
                    }
                    placeholder="Enter website address..."
                    spellCheck={false}
                    style={{
                      width: "100%",
                      height: 34,
                      padding: "0 12px",
                      background: "#252630",
                      border: "1px solid #393a46",
                      borderRadius: 6,
                      color: "#eee",
                      outline: "none",
                    }}
                  />

                </form>

                <button className="browser-control" title="Open Claude"
                  onClick={() => {
                    setBrowserUrl("https://google.com");
                    window.auralith.navigateBrowser("https://google.com");
                  }}>
                  <ExternalLink size={17} />
                </button>

              </header>

              {/* BROWSER VIEWPORT */}

              <div
                ref={browserContainerRef}
                className="browser-viewport"
                style={{
                  flex: 1,
                  minHeight: 0,
                  position: "relative",
                  overflow: "hidden",
                  background: "#1e1f26",
                }}
              >

                {!activeProfile && (
                  <div className="empty-state">
                    <UserCircle size={42} />

                    <h3>No browser account selected</h3>

                    <p>Add an account to start browsing.</p>

                    <button
                      className="primary-button"
                      onClick={addProfile}
                    >
                      Add Account
                    </button>
                  </div>
                )}

                {browserLoading && (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "grid",
                      placeItems: "center",
                      color: "#999",
                      pointerEvents: "none",
                      zIndex: 1,
                    }}
                  >
                    Opening browser...
                  </div>
                )}

                {browserError && (
                  <div
                    style={{
                      position: "absolute",
                      top: 15,
                      left: 15,
                      right: 15,
                      padding: 12,
                      background: "#472b30",
                      color: "#ffb5b5",
                      borderRadius: 6,
                      zIndex: 2,
                    }}
                  >
                    {browserError}
                  </div>
                )}

              </div>

              {/* BROWSER STATUS */}

              <footer
                style={{
                  height: 27,
                  minHeight: 27,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0 12px",
                  background: "#20212a",
                  borderTop: "1px solid #30313b",
                  color: "#888",
                  fontSize: 11,
                }}
              >

                <span>
                  {profiles.find((p) => p.id === activeProfile)?.name ??
                    "No account"}
                </span>

                <span>Auralith Browser</span>

              </footer>

            </>

          )}

        </section>

        {/* ADD ACCOUNT DIALOG */}

      {addProfileDialogOpen && (
        <div
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setAddProfileDialogOpen(false);
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0, 0, 0, 0.65)",
            backdropFilter: "blur(4px)",
          }}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              addProfile();
            }}
            style={{
              width: 380,
              padding: 25,
              background: "#191a20",
              border: "1px solid #343640",
              borderRadius: 14,
              boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 20,
              }}
            >
              <h2 style={{ fontSize: 19, fontWeight: 500 }}>
                Add Browser Account
              </h2>

              <button
                type="button"
                onClick={() => setAddProfileDialogOpen(false)}
                style={{
                  background: "transparent",
                  color: "#858690",
                }}
              >
                <X size={20} />
              </button>
            </div>

            <label
              htmlFor="profile-name"
              style={{
                display: "block",
                fontSize: 13,
                color: "#a0a1aa",
                marginBottom: 8,
              }}
            >
              Account name
            </label>

            <input
              id="profile-name"
              autoFocus
              value={newProfileName}
              onChange={(event) => setNewProfileName(event.target.value)}
              placeholder="e.g. Personal, Work, Development"
              maxLength={40}
              style={{
                width: "100%",
                height: 42,
                padding: "0 12px",
                background: "#252630",
                border: "1px solid #393a46",
                borderRadius: 7,
                color: "#eee",
                outline: "none",
                fontSize: 14,
              }}
            />

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                marginTop: 25,
              }}
            >
              <button
                type="button"
                onClick={() => setAddProfileDialogOpen(false)}
                style={{
                  padding: "10px 16px",
                  background: "#292a32",
                  borderRadius: 7,
                  color: "#bbb",
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={!newProfileName.trim()}
                style={{
                  padding: "10px 18px",
                  background: newProfileName.trim() ? "#5865a8" : "#343640",
                  borderRadius: 7,
                  color: "white",
                  opacity: newProfileName.trim() ? 1 : 0.5,
                }}
              >
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}

      </main>

    </div>
  );
}



function getFileIcon(filename: string) {

  const extension = filename.split(".").pop()?.toLowerCase() ?? "";

  if (extension === "html") {
    return <Code2 size={19} className="html-icon" />;
  }

  if (["css", "scss", "sass"].includes(extension)) {
    return <Hash size={19} className="css-icon" />;
  }

  if (["js", "jsx", "ts", "tsx"].includes(extension)) {
    return <Code2 size={19} className="js-icon" />;
  }

  return <File size={19} className="file-icon" />;
}