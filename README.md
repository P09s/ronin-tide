# Ronin Tide

Anime samurai themes for [Orca](https://github.com/stablyai/orca), inspired by Demon Slayer and Jujutsu Kaisen and drawn like woodblock prints. A swordsman lives in your sidebar, and his scene follows your agents.

Unofficial, with original art and an original character.

![The swordsman panel in Water, Flame and Wisteria](screenshots/sidebar.webp)

## Install

```sh
orca plugin install P09s/ronin-tide
```

Then:

1. In **Settings, Appearance**, pick a Ronin Tide app theme, the terminal theme of the same name, and Ronin Tide Crests as the icon theme.
2. Open the **Ronin Tide** panel in the right sidebar.
3. To see the moving background, set **Background opacity** to 0.8 (search for "opacity" in Settings).

## The scene

| Your agents | The scene |
|---|---|
| None active | Moonlit night, drifting wisteria petals |
| Working | Water coils around the swordsman; more agents, more water |
| Waiting for you, or needing approval | The blade glows red and embers rise |
| Just finished | One cut, then sunrise for three minutes |

Each agent is a paper lantern hanging from the beam, with its name on a slip: teal with moving water while it works, burning red when it needs you, gold when it is done. Lanterns sway, and swing when your cursor brushes them.

The swordsman dresses for your theme. In Flame he wears black and the water becomes fire; in Wisteria he wears lavender and it becomes a stream of blossoms. With any other theme he wears Water's indigo.

The round button on the beam holds any one scene. It goes back to following your agents when the panel reopens.

The panel reads agent status, and the open workspace's terminal titles to name the agents. It has no background worker, network access or access to your files. It follows your system's reduced motion setting.

For agent counts in the status bar and a click that takes you to the agent waiting for you, add the separate [Ronin Tide Jump](https://github.com/P09s/ronin-tide-jump) plugin. It needs full access; this one does not.

## What's in it

- **Themes**, each with a matching terminal palette: Water (dark indigo), Flame (charcoal and ember) and Wisteria (light lavender).
- **Crests**, a file icon set: round crests for code, paper slips for documents, folders with a wave band. One set works on all three themes.
- **The Ronin Tide panel** in the right sidebar.

## Full-size scene

Press **+** in the tab bar and choose **Ronin Tide scene**. It opens a small `.ronin` file as a wide
version of the sidebar scene, with the swordsman and a lantern for each agent in that workspace.

## Moving backgrounds

Each theme has a 12-second looping landscape behind your chats and terminals: wisteria petals on a
moonlit lake, maple leaves and embers, or pale blossoms. Orca shows it only when **Background
opacity** is below 1 (search for "opacity" in Settings); 0.8 keeps text easy to read. With reduced
motion on, Orca shows a still picture instead. Sidebars and editors stay solid.

`npm run backgrounds` renders them again from the panel's own art, and `npm run art` the icons and
cover. They need Google Chrome, ffmpeg and cwebp.

## App icon

`assets/app-icon-water.png`, `-flame.png`, `-wisteria.png` and `-wisteria-orca.png` are made for Orca's own icon: in
**Settings, Appearance, App Icon**, choose **Custom…** and pick one.

## Develop

```sh
npm test
npm run icons   # after editing scripts/build-icons.mjs
npm run screenshots
orca plugin validate .
orca plugin dev watch .
```

## Licence

MIT. The character, artwork and code are original and were made for this plugin. It is a fan-made theme, not affiliated with or endorsed by Orca, Demon Slayer, Jujutsu Kaisen or their owners.
