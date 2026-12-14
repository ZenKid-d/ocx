# ocx

[![CI](https://github.com/ZenKid-d/ocx/actions/workflows/ci.yml/badge.svg)](https://github.com/ZenKid-d/ocx/actions/workflows/ci.yml)
[![Release](https://github.com/ZenKid-d/ocx/actions/workflows/release.yml/badge.svg)](https://github.com/ZenKid-d/ocx/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**ocx** is a fork of [OpenCode](https://github.com/anomalyco/opencode), the open source AI coding agent.

> **Disclaimer:** ocx is an independent fork. It is not affiliated with, endorsed by,
> or supported by the OpenCode team. For the original project visit
> [opencode.ai](https://opencode.ai).

[Русская версия](./README.ru.md)

## What's different from OpenCode

- **Own identity:** binary `ocx`, its own config/data directories, custom splash screen and TUI design.
- **Built-in agents:** `planner` (extended planning agent) and `reviewer` (code review agent).
- **Providers:** all built-in OpenCode models plus Xiaomi Mimo Token Plan integrations.
- **Privacy:** telemetry is disabled; update checks point at this repository's GitHub Releases.
- **Compatibility:** reads your existing OpenCode global configuration (`~/.config/opencode`, `~/.opencode`) while keeping its own data isolated in `~/.local/share/ocx` and friends.

## Providers

Built-in OpenCode models work out of the box. Xiaomi Mimo Token Plan connects
through integrations:

```sh
ocx auth login xiaomi-token-plan-sgp   # Singapore; also -ams (Europe), -cn (China)
```

The key is entered at the prompt and stored in ocx's own database
(`~/.local/share/ocx`).

## Installation

```sh
# From GitHub Releases (Linux amd64/arm64)
curl -fsSL https://raw.githubusercontent.com/ZenKid-d/ocx/dev/install | bash
```

Or download a binary from the [Releases](https://github.com/ZenKid-d/ocx/releases) page.

## Development

Requires [Bun](https://bun.sh) (see `packageManager` in `package.json`).

```sh
git clone https://github.com/ZenKid-d/ocx.git
cd ocx
bun install
bun dev          # run the V2 CLI and TUI
```

### Verification

```sh
bun run check     # lint + typecheck (canonical)
cd packages/core && bun run test
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) and [docs/UPSTREAM.md](./docs/UPSTREAM.md) for details.

## Updating

```sh
ocx upgrade
```

Checks the update mirror (this repository's GitHub Releases).

## License

[MIT](./LICENSE) — Copyright (c) the OpenCode authors and contributors.
ocx modifications are distributed under the same license.
