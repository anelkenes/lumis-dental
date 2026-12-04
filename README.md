# Lumis Dental — лендинг стоматологии (демо)

Короткий одностраничный сайт вымышленной клиники **Lumis Dental** (Алматы). Сине-белая гамма, анимации, без сборки: чистые HTML, CSS и JS.

Живая версия: https://anelkenes.github.io/lumis-dental/

## Структура

```
index.html       страница
css/styles.css   стили
js/site.js       анимации, слайдер отзывов, FAQ, форма
assets/          фото (WebP) и favicon
fonts/           шрифт Onest (woff2)
```

## Что заменить под реальную клинику

- Номер WhatsApp: сейчас стоит заглушка `77000000000`. Замените его в `js/site.js` (константа `WA`) и в `index.html` (атрибуты `href="https://wa.me/77000000000"`, в том числе в форме).
- Название, адрес («пр. Аль-Фараби, 77»), часы работы, цены и отзывы в `index.html`. Все данные придуманы для демо.
- Фото в `assets/` сгенерированы нейросетью. Подставьте реальные.
- Ссылку в `og:image` в `<head>` после смены адреса сайта.

## Как открыть на GitHub Pages

Репозиторий → Settings → Pages → Source: Deploy from a branch → ветка `main`, папка `/ (root)`.

## Как позже импортировать в Vercel

1. Зайдите на [vercel.com/new](https://vercel.com/new) и подключите GitHub.
2. Выберите репозиторий `lumis-dental` и нажмите Import.
3. Framework Preset: **Other**. Build Command и Output Directory оставьте пустыми.
4. Нажмите Deploy. Каждый следующий push в `main` будет выкладываться автоматически.

Свой домен: Project → Settings → Domains → Add.

## Локальный просмотр

```
python3 -m http.server 8000
```

Откройте http://localhost:8000. Все пути в проекте относительные, поэтому сайт работает и в корне домена, и в подпапке (`/lumis-dental/`).
