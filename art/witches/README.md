# Witch art

Final character art from the owner, added 2026-11-20. It replaces the placeholder SVG witches.

There are two sets:
- **Halloween set** (`<witch>.*`, `group.*`): shown in the costume theme. Added 2026-11-20.
- **Everyday set** (`<witch>-plain.*`, `group-plain.*`): shown in the grimoire theme (settings "plain"). Added 2026-12-03. Every witch holds a spoon or a ladle.

## Folders
- `original/`: the files as the owner supplied them.
  - Six witches, one file each, per set.
  - `group.jpg`: all six witches in a night kitchen with pumpkins (Halloween).
  - `group-plain.jpg`: all six witches around a glowing cauldron (everyday).
  - `roster.jpg`: a reference sheet that labels each witch's role. It is a reference only. Don't use it in the app.
- `cutout/`: the six witches with a transparent background, cropped to the figure, 1200 px tall. Use these to make other sizes.
- `web/`: ready for the app.
  - The six witches as transparent WebP files, 720 px tall.
  - `group.webp` and `group-plain.webp`, 1600 px wide.
  - About 500 KB per set. A visitor loads only the set of their theme; `scripts/checkDist.mjs` limits each set to 600 KB.

The cutouts were made with Apple Vision subject lifting (`VNGenerateForegroundInstanceMaskRequest`, cropped to the figure, 1200 px tall). A thin light edge remains around each figure, like a sticker outline. The web files were made with `cwebp -q 82 -alpha_q 90 -m 6 -resize 0 720` (witches) and `cwebp -q 80 -m 6 -resize 1600 0` (group).

## The witches
Each file is named by the app's `Witch` key.

| File | Witch | Role (from `roster.jpg`) | Look | Holds |
|---|---|---|---|---|
| `katsuobushi` | 鰹節 | 仕切り役 (the leader) | rust-red cloak, orange bob, stern | an hourglass; she points |
| `chicken` | 鶏ガラ | ムードメーカー | white and gold dress, feathered hat, cheerful | gives a peace sign |
| `pork` | 豚骨 | 暴走するボケ | cream coat with flames, bones on her hat, shouting | a ladle |
| `kombu` | 昆布 | のんびり | green robe, long wavy hair, yawning | an hourglass |
| `shellfish` | 貝 | 常識人 | blue robe, shells on her hat, glasses | a book and quill |
| `niboshi` | 煮干し | ひねくれ者 | gray coat, a fish on her hat, arms crossed | a broom |

### Everyday set (`-plain`)

| File | Look | Holds |
|---|---|---|
| `katsuobushi-plain` | navy hat with a purple band, orange and purple starry dress, red cape, stern | points; a spoon with a katsuobushi-shaving charm |
| `chicken-plain` | white hat with gold feathers, feathered yellow skirt, small wings, cheerful | waves; a spoon dripping golden oil |
| `pork-plain` | cream hat with bones, cream and pink frilled dress, laughing | a ladle with a bone charm |
| `kombu-plain` | green hat, long wavy green hair, dark green layered dress, yawning | a spoon with a knotted-kombu charm |
| `shellfish-plain` | blue hat with shells, glasses, lavender shell-scalloped dress | a book and a notepad; a spoon with a pearl-in-shell charm |
| `niboshi-plain` | fish-scale hat and dress, gray jacket, smirking, arms crossed | a spoon; a small dried fish on her chain belt |
