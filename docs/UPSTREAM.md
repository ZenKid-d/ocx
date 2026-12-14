# Работа с апстримом (upstream)

Форк **ocx** основан на [anomalyco/opencode](https://github.com/anomalyco/opencode), ветка `dev`.

## Ремоуты

- `origin` — https://github.com/ZenKid-d/ocx.git (форк)
- `upstream` — https://github.com/anomalyco/opencode.git (апстрим)

## Автоматический мёрж (по понедельникам)

`.github/workflows/upstream.yml` раз в неделю (и по кнопке) вливает
`upstream/dev` в ветку `upstream-merge` и открывает PR в `dev`.
Дальше — как обычный PR: дождаться зелёного CI и смержить.
Если есть конфликты, workflow падает с ошибкой: смержить локально по шагам ниже.

## Процесс обновления (вручную, каждый релиз апстрима)

```sh
git fetch upstream
git checkout dev
git merge upstream/dev        # разрешить конфликты
bun install                   # если менялись зависимости
bun run typecheck
bun run lint
cd packages/core && bun run test && cd ../..
git tag vX.Y.Z-ocx.N
git push origin dev --tags
```

Тег запускает GitHub Actions (`release.yml`): сборка linux amd64/arm64 →
публикация GitHub Releases с JSON-манифестом версий (зеркало автообновления `ocx`).

## Правила минимизации конфликтов

1. Все переименования (бренд `ocx`, каталоги) — через **константы** в одном месте,
   а не размазаны по коду.
2. Кастомные агенты (`planner`, `reviewer`) и дизайн TUI — в **отдельных файлах**,
   минимальные правки в общих.
3. Отключённая телеметрия — точечными вырезами с пометками `// ocx: telemetry disabled`.
4. Свои CI- workflow — отдельными файлами (`ci.yml`, `release.yml`), не править
   апстримовские workflow без нужды.
