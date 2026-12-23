# Marketing image credits

| File | Source | License |
|---|---|---|
| `demo-girl.jpg` | Unsplash — photo id `photo-1780733059130-fd07a8bc5256` (`https://images.unsplash.com/photo-1780733059130-fd07a8bc5256`) | [Unsplash License](https://unsplash.com/license) — free for commercial use, no attribution required |

`demo-girl.jpg` is the single demo headshot for "Alex Morgan", the one
fictional person used by every demo card on the site (see
`SAMPLE_DATA` / `DEMO_HEADSHOT` in `src/components/card-templates/types.tsx`).
It is cropped square and face-centred so it works both as a circular avatar
and as the full-height panel in the Photo First template.

`demo-girl-480.jpg` (480px) and `demo-girl-face.jpg` (160px, a tighter crop on
the face) are the same photo resized, for the places it is shown small
(2026-12-23: the 900px file was being downloaded for 28px avatars). The 900px
original stays for the one large use, the Swift Links demo's cover photo.

Only free `images.unsplash.com` assets are used here — never `plus.unsplash.com`,
which is Unsplash+ and requires a paid subscription.

`hero-share.jpg` and `watch-share.jpg` (Apple press photographs of NameDrop,
uncredited) were removed on 2026-09-11. The Apple Watch section now renders the
product itself (`src/components/site/WatchShareImage.tsx`).
