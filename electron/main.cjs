const { app, BrowserWindow, Menu, shell, ipcMain, session } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

// One window only: two copies would overwrite each other's autosave.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let win = null;

function createWindow() {
  const preloadPath = path.resolve(__dirname, "preload.cjs");
  console.log("[save] preload exists:", fs.existsSync(preloadPath), preloadPath);
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: "Droid Tycoon",
    backgroundColor: "#0a0a0b",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      preload: preloadPath,
    },
  });

  Menu.setApplicationMenu(null);
  win.webContents.on("preload-error", (_event, preloadPath, error) => {
    console.error("[save] PRELOAD FAILED", preloadPath, error);
  });
  win.webContents.on("did-finish-load", () => {
    const raw = readSave();
    const payload = JSON.stringify(raw || "");
    win.webContents.executeJavaScript(`window.__incomingSave = ${payload}; "ok"`).catch((err) => {
      console.error("[save] inject failed", err);
    });
    win.webContents.executeJavaScript("window.droidSave ? 'bridge-ok' : 'bridge-missing'").then((status) => {
      console.log("[save] page loaded.", status);
    }).catch(() => {});
    const pull = () => {
      if (!win || win.isDestroyed()) return;
      win.webContents
        .executeJavaScript("window.__saveReady && window.__flushDroidSave ? window.__flushDroidSave() : ''")
        .then((data) => {
          if (data) {
            writeSave(data);
            win.setTitle("Droid Tycoon · saved");
          }
        })
        .catch((err) => console.error("[save] pull failed", err));
    };
    setTimeout(pull, 1500);
    setInterval(pull, 2000);
  });
  win.loadFile(path.join(__dirname, "..", "dist", "index.html"));

  // F11 toggles fullscreen (the menu that normally provides it is hidden).
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type === "keyDown" && input.key === "F11") {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });

  // The game never navigates away; send any web link to the default browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith("file://")) event.preventDefault();
  });

  win.on("close", (event) => {
    if (win.__saving) return;
    event.preventDefault();
    win.__saving = true;
    const finish = () => {
      writeSave(latestSave);
      win.destroy();
    };
    win.webContents
      .executeJavaScript("window.__flushDroidSave && window.__flushDroidSave()")
      .then((data) => {
        if (data) writeSave(data);
        finish();
      })
      .catch(finish);
    setTimeout(finish, 800);
  });

  win.on("closed", () => {
    win = null;
  });
}

app.on("second-instance", () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  for (const file of saveFiles()) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file + ".alive", "electron can write here\n");
      console.log("[save] write test ok", file);
    } catch (err) {
      console.error("[save] write test failed", file, err);
    }
  }
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

function saveFiles() {
  return [path.join(app.getPath("userData"), "droid-tycoon-save.json")];
}

let latestSave = null;
let gotSave = false;

function writeSave(data) {
  if (!data) return;
  const next = String(data);
  let incoming = null;
  try { incoming = JSON.parse(next); } catch { return; }
  latestSave = next;
  gotSave = true;
  for (const file of saveFiles()) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, next);
      console.log("[save] wrote", incoming.credits, "credits", incoming.droids?.length || 0, "droids to", file);
    } catch (err) {
      console.error("[save] write failed", file, err);
    }
  }
}

function readSave() {
  let best = null;
  let bestWall = -1;
  for (const file of saveFiles()) {
    try {
      if (!fs.existsSync(file)) continue;
      const raw = fs.readFileSync(file, "utf8");
      const parsed = JSON.parse(raw);
      const wall = parsed.lastWall || 0;
      if (wall >= bestWall) {
        best = raw;
        bestWall = wall;
      }
      console.log("[save] found", file, "credits", parsed.credits, "droids", parsed.droids?.length || 0);
    } catch (err) {
      console.error("[save] read failed", file, err);
    }
  }
  return best;
}

ipcMain.handle("load-save", () => readSave());
ipcMain.handle("save-path", () => saveFiles()[1]);
ipcMain.on("save-now", (_event, data) => writeSave(data));

app.on("before-quit", () => {
  writeSave(latestSave);
  try { session.defaultSession.flushStorageData(); } catch {}
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
