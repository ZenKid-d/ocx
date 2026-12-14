# ocx

[![CI](https://github.com/ZenKid-d/ocx/actions/workflows/ci.yml/badge.svg)](https://github.com/ZenKid-d/ocx/actions/workflows/ci.yml)
[![Release](https://github.com/ZenKid-d/ocx/actions/workflows/release.yml/badge.svg)](https://github.com/ZenKid-d/ocx/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

**ocx** — форк [OpenCode](https://github.com/anomalyco/opencode), open source AI-агента для программирования.

> **Дисклеймер:** ocx — независимый форк. Проект не аффилирован, не одобрен и не поддерживается
> командой OpenCode. Оригинальный проект: [opencode.ai](https://opencode.ai).

[English version](./README.md)

## Отличия от OpenCode

- **Собственная идентичность:** бинарник `ocx`, свои каталоги конфигурации и данных, своя заставка и дизайн TUI.
- **Встроенные агенты:** `planner` (расширенный агент-планировщик) и `reviewer` (агент ревью кода).
- **Провайдеры:** все встроенные модели OpenCode плюс интеграции Xiaomi Mimo Token Plan.
- **Приватность:** телеметрия и проверка версий апстрима отключены; зеркало обновлений указывает на GitHub Releases этого репозитория.
- **Совместимость:** читает существующую глобальную конфигурацию OpenCode (`~/.config/opencode`, `~/.opencode`), но хранит свои данные изолированно.

## Установка

```sh
# Из GitHub Releases (Linux amd64/arm64)
curl -fsSL https://raw.githubusercontent.com/ZenKid-d/ocx/dev/install | bash
```

Либо скачайте бинарник со страницы [Releases](https://github.com/ZenKid-d/ocx/releases).

## Провайдеры

Встроенные модели OpenCode доступны сразу. Xiaomi Mimo Token Plan подключается
через интеграции:

```sh
ocx auth login xiaomi-token-plan-sgp   # Singapore; также -ams (Europe), -cn (China)
```

Ключ вводится в приглашении и хранится в собственной базе ocx
(`~/.local/share/ocx`).

## Разработка

Требуется [Bun](https://bun.sh) (версия из поля `packageManager` в `package.json`).

```sh
git clone https://github.com/ZenKid-d/ocx.git
cd ocx
bun install
bun dev          # запуск CLI и TUI (V2)
```

### Проверка

```sh
bun run typecheck
bun run lint
cd packages/core && bun run test
```

Подробнее — в [CONTRIBUTING.md](./CONTRIBUTING.md) и [docs/UPSTREAM.md](./docs/UPSTREAM.md).

## Обновление

```sh
ocx upgrade
```

Проверяет зеркало обновлений (GitHub Releases этого репозитория).

## Лицензия

[MIT](./LICENSE) — Copyright (c) авторы и контрибьюторы OpenCode.
Изменения форка распространяются по той же лицензии.
