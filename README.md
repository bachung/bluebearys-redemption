# Bluebeary's Redemption

A third-person sword-fighting game that runs in the browser. You are a gray-blue plush bear with a glowing katana, and the other toys in the workshop have been dyed red.

![Title screen](docs/title.jpg)

## How to play

Five waves, ending with Big Red. Choose Normal or Lethal on the title screen.

- **Blue star:** parry only.
- **Red cross:** dodge only.
- **No glint:** parry, guard or dodge.
- **Heavies** drain the gold guard bar, hardest on the nearest bear (or the one you are locked on to). Once it breaks, switch to lights.
- **Standoffs:** hold light attack, and let go when the bear lunges.

| Stance | Best against | Feel |
| --- | --- | --- |
| Needle | Brawlers | Fast and straight, with the easiest perfect parry |
| Ribbon | Throwers | Wide cuts on quicker feet |
| Thimble | Mallet bears | Slow and crushing, and blocking costs half |

## Controls

| Action | Keyboard and mouse | Controller (Xbox / Steam) |
| --- | --- | --- |
| Move | WASD or arrows | Left stick |
| Light attack | Click or J | X |
| Heavy attack (hold to charge) | Right click or K | Y |
| Dodge (twice to roll) | Space | B or A |
| Parry (hold to guard) | F | LB / L1 |
| Change stance | R, wheel, or 1 2 3 | LT / L2, or the d-pad |
| Lock on | Tab | Right stick click |
| Switch target | Flick the mouse, or T | Flick right stick, or View |
| Comfort Crush | Q | RT / R2 |
| Seam Rip | E | RB / R1 |
| Pause | Esc | Menu |

Touch works too. Buttons can be changed from the pause menu.

## Graphics settings

Open **Graphics** from the title screen or the pause menu. The picture stays live beside the panel, so you can see each change.

- **Auto** starts at High (Medium on touch screens) and lowers resolution, then detail, if the frame rate drops.
- **Low, Medium, High and Ultra** are fixed presets. Changing any single option makes it Custom.
- If it runs slowly, lower resolution and fur first, then floor reflections.

## Run it locally

There is no build step, but the browser needs a web server to load the files:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## What is in here

- `index.html`, `css/`, `js/`: the game
- `assets/`: models, textures and baked light
- `vendor/`: [three.js](https://threejs.org), MIT licensed
- `tools/`: the Python and Blender scripts that made the assets (the source `.blend` is not included)
- `dev/view.html`: a pose viewer for the animations

## Credits

This is an unofficial fan game. Bluebeary is a Ty Pluffies character. This project is not made, endorsed or sponsored by Ty Inc.
