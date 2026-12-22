# WD-Project  (WDTetris)

WDTetris is a multiplayer-capable Tetris desktop game built with **Electron**, HTML, CSS and browser-side JavaScript. The client provides account access, solo games, versus lobbies, rankings, account statistics and settings. The Electron client communicates with a Node.js server over HTTP and WebSockets; the server is responsible for authentication, persistent user data and game coordination.


## Contents

- [Features](#features)
- [Architecture](#architecture)
- [How the client works](#how-the-client-works)
- [Communication with the server](#communication-with-the-server)
- [Requirements](#requirements)
- [Running the application](#running-the-application)
- [Server and database setup](#server-and-database-setup)
- [API usage](#api-usage)
- [Contributions](#contributions)

## Features

- **User accounts:** login and registration through the server, with an authentication token kept in `localStorage`.
- **Main menu:** navigation to solo, versus, rankings, account and settings pages.
- **Solo Tetris:** a 12-column by 20-row board, piece movement and rotation, hard drop, hold, next-piece previews, score, level and elapsed-time HUD.
- **Versus mode:** create or join a lobby using a lobby code, play against another user and display the opponent's board and username.
- **Rankings:** separate solo and versus leaderboards, with the logged-in user's row highlighted.
- **Account page:** displays match statistics and versus match history.
- **Settings:** volume control, fullscreen/windowed selection and light, dark or custom background themes.
- **Animated background:** a generated grid of animated 3D-style cubes.

## Architecture

The project follows a client/server architecture:

1. The **Electron client** displays the single-page interface and runs the Tetris game logic.
2. The **Electron main process** creates the application window and performs server HTTP requests using Electron's `net.fetch`.
3. A **preload script** exposes a small, controlled API to the renderer through `contextBridge`.
4. The **Node.js server** handles application requests, authentication, user data and real-time game communication.
5. **MongoDB** is the persistent data store required by the project specification.

The client uses HTTP for account, settings, statistics and ranking requests. WebSockets are used for real-time solo and versus game messages.

The required deployment model is that the Node.js server and MongoDB run on the department-provided remote machine, while the Electron client connects to that server over the network.


## How the client works

### Single-page navigation

`window/index.html` contains the application's page sections. They are shown and hidden instead of loading a new HTML document for each screen.

The `Page` class in `window/index.js` registers each page with a name, CSS selector and optional load/unload callbacks. `page.showPage(name)` hides the current page, calls its unload callback when present, displays the requested page and calls its load callback.

At startup, the client checks `localStorage` for `user_token`. If a token exists, it opens the main menu; otherwise, it opens the login page.

### Electron main process and preload

`main.js` creates a `BrowserWindow` and loads `window/index.html`. Its preload path points to `window/renderer.js`.

The preload script uses `contextBridge.exposeInMainWorld` to expose the `electron` object to the renderer. The exposed methods are:

- `electron.fetch(path, options)` — invokes the main-process HTTP fetch handler.
- `electron.getServer()` — returns the configured server hostname.
- `electron.closeApp()` — asks the main process to quit the application.
- `electron.setFullscreen(fullscreen)` — asks the main process to change the window's fullscreen state.

This keeps direct Electron IPC access out of the page scripts. The main process registers the corresponding IPC handlers.

### Tetris implementation

The core game is implemented in `window/tetris.js` without a canvas. The board is represented as a two-dimensional array of `Cell` objects and rendered as HTML `div` elements. Each row is rendered as a flex row and each cell receives its colour through a CSS custom property.

The `Board` class owns the board representation and provides drawing and serialization/deserialization methods. `Tetris` extends `Board` and manages the active piece, piece generation, movement, rotation, collision checks, line clearing, scoring, levels, hold, previews and game-over state. `TetrisHUD` updates the score, level, timer, held piece and upcoming-piece previews.

The solo and versus pages create a `Tetris` instance after receiving the initial game data from the server. In versus mode, a second `Board` instance represents the opponent's board; incoming WebSocket messages update it.

### Account and settings

The login page sends login or registration details to the server. On successful login, the returned user token is stored in `localStorage` and the main menu is displayed.

The main menu requests the current user's information. The account and rankings pages request their data when opened and populate their HTML tables/lists.

Settings are loaded from the locally cached settings object and submitted to the server when the settings page is unloaded. The custom theme colour is currently stored separately in `localStorage` as `custom_theme_color` in the supplied client implementation. (CHANGE THIS LATEEEEEEEEEEER PLS)

## Communication with the server


## Requirements

- Node.js compatible with the project's Electron version.
- `pnpm` (the package declares `pnpm@12.28.0`).
- Internet/network access to reach the configured WDTetris server.
- For local server development: MongoDB and the server source code (not included in the supplied client archive).

The supplied client package lists Electron as its development dependency. No additional client libraries are declared.

## Running the application

From the client project directory:

```bash
pnpm install
```

To run the client against the configured department server:

```bash
pnpm start
```

The `start` script sets:

```text
SERVER=web-dev-grupo15.dei.uc.pt:3000
```

and launches Electron.

To run against a local server, use the debug script:

```bash
pnpm debug
```

The debug script launches Electron with the default server setting, `localhost:3000`. Make sure the local server is running first.

## Server and database setup


## API usage


## Contributions

| Duarte Lopes Gomes da Costa | o teu numerosinho de estudante pfv | Initial development of Tetris Game Logic | Development of Websocket Logic | Development of Server Logic | Development of Database | Development of Account Logic

| Tiago Peralta Rodrigues | 2022209338 | Development of Tetris Game Logic | Development of project frontend | Development of Settings (except sound) | Development of README


Throughout the project all decisions pertaining to the database, regarding how, which and in what format the data was kept, were discussed by the 2 group members