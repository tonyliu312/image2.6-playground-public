# 14｜国漫动态诗画

把一首小诗编成六个镜头。开场从梅枝间看见人物，第二镜把眼神叠入月夜，金蝶从指尖起飞，转到泪光和灯市回眸，最后让题字落在湖面留白处。

![山河照月六镜预览](preview.jpg)

[打开 Skill](skill/guoman-lyric-film/SKILL.md) · [编辑时间表](skill/guoman-lyric-film/assets/poem.json) · [换稿与排版](skill/guoman-lyric-film/references/production.md)

## 直接使用

下载仓库后，将完整的 `skill/guoman-lyric-film` 文件夹复制到 Codex 的 skills 目录。新会话中可直接说：

> 用 $guoman-lyric-film 做一支《白露》国漫短片。保留六镜画稿，改写成秋夜主题，落款改为白露。最后一镜先留白一秒，再出现「蒹葭苍苍」。交付六镜预览和静音 MP4。

也可以提供一段自己的音乐和文案，让 Codex 根据起句与重音修改时间表。人物回眸由六格表情画稿驱动，其他画面依靠镜头、独立前景、光效和粒子运动。换主题时可另备新角色与场景。

## 在本地运行

进入 `skill/guoman-lyric-film` 目录，用 Python 3.10 或更高版本运行。需要支持 OpenGL 3.3 的图形环境和本地可用的中文字体。

```sh
python -m pip install -r scripts/requirements.txt
python scripts/render.py preview board.jpg
python scripts/render.py render silent.mp4
```

默认《山河照月》为 1920 × 816、24 fps、24 秒，共 576 帧。复制 `assets/poem.json` 为新的 `film.json`，可以更改每镜秒数、题字和出字时间。

```sh
python scripts/render.py preview revised.jpg --config film.json
python scripts/render.py render music.mp4 --config film.json --audio music.wav
python scripts/render.py render clean.mp4 --config film.json --clean
```

请给每次输出使用新文件名。自选音乐按画面长度截断或在末尾补静音。包内包含 AI 生成的国漫画稿、独立示例文案、渲染脚本与着色器。音乐和字体由使用者自行提供。

[返回玩法库](../../README.md)
