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
- **Встроенные агенты:** `planner`, `reviewer`, `docs-writer`, `test-writer`, `security-auditor`.
- **Встроенные команды:** `/commit`, `/pr`, `/docs` плюс апстримные `/init` и `/review`.
- **Своя тема по умолчанию:** бирюзовая `ocx`; темы `opencode` и `opencode-classic` остаются доступны.
- **Провайдеры:** все встроенные модели OpenCode плюс интеграции Xiaomi Mimo Token Plan.
- **Приватность:** телеметрия и проверка версий апстрима отключены; зеркало обновлений указывает на GitHub Releases этого репозитория.
- **Совместимость:** читает существующую глобальную конфигурацию OpenCode (`~/.config/opencode`, `~/.opencode`), но хранит свои данные изолированно.

## Установка

```sh
# Из GitHub Releases (Linux amd64/arm64)
curl -fsSL https://raw.githubusercontent.com/ZenKid-d/ocx/dev/install | bash
```

Либо скачайте бинарник со страницы [Releases](https://github.com/ZenKid-d/ocx/releases).

В Arch Linux можно собрать пакет из `packaging/aur` (`makepkg -si`); см. [docs/AUR.md](./docs/AUR.md).

## Встроенные агенты

| Агент | Режим | Может менять файлы | Назначение |
| --- | --- | --- | --- |
| `planner` | primary | нет | составление плана реализации |
| `reviewer` | primary | нет | ревью диффа или репозитория |
| `docs-writer` | primary | да | обновление README и документации |
| `test-writer` | primary | да | написание и починка тестов |
| `security-auditor` | primary | нет | аудит кода на уязвимости |

Агенты переключаются `Tab`. Read-only агенты сохраняют доступ к shell, но запрещают правки.

## Встроенные команды

- `/commit` — разложить текущую работу на логичные коммиты `type(scope): summary`
- `/pr` — запушить ветку и открыть pull request через `gh`
- `/docs` — обновить документацию, затронутую изменениями
- `/init`, `/review` — команды апстрима

## Миграция из OpenCode

```sh
ocx migrate --dry-run   # показать, какие сессии будут импортированы
ocx migrate             # импортировать их в исходные каталоги
```

`ocx migrate` читает регистрацию запущенного сервиса OpenCode
(`~/.local/state/opencode` по умолчанию); `--from <url>` или `--from <state-dir>`
укажут другой сервис, `--directory` переопределит каталог назначения.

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
