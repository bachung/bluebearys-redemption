# Bluebeary's Redemption

A third-person sword-fighting game that runs in the browser. You are a grey-blue plush bear with a glowing katana, and the other toys in the workshop have been dyed red.

![Title screen](docs/title.jpg)

## Two ways to play

**The story.** Big Red has dyed the whole house. Start in the workshop and take it back: the toy shop, a flooded laundry room, a moonlit garden, and the dollhouse where he lives. Six camps, three bosses and a handful of small favours, in one connected world. Freed bears move back into the workshop.

Off the beaten track there are ten more places, each with at least one camp you can take on whenever you like:

- **The kitchen at night.** The camp is on the worktop, next to a kettle. When it whistles, every bear looks up. Turn it down, turn it up on purpose, or tip it over and hide in the steam.
- **The model railway.** The camp rides a moving train. Jump on at the platform, climb on from the grass, or hold the train at the lever.
- **The attic.** Moonbeams slide across the floor and show you up. Two bears patrol overhead in paper planes, and yarn or a button brings them down.
- **The flooded bathroom.** Water on every side, a raft in the middle, and bears in goggles who swim up from below. Shove them in.
- **The roof.** Snow at night, sledging bears, and chimneys with a good deal of snow on them. The Lamplighter waits at the far end.
- **The Meadow.** Past the garden wall there is only grass. Three camps in the open (a picnic, a pencil fort and a hill of pinwheels), bears with pencils for lances, and The Wayfarer under the red tree. If you are not sure where to go, stand still and watch which way the wind blows.
- **The Needlewood**, north of the Meadow. Firs, and knitting needles as tall as firs. A sawmill with a stack of pencils at the top of a bank, a clearing strung with bells on thread, lookout posts joined by rope bridges, trapper bears with a noose, and the Huntress in the mist.
- **The Patchwork Fields**, to the south. Corn, pumpkins and scarecrows, some of which are only pretending. A barn with a bale on a rope, a windmill whose sails come right down to the ground, a village fair with a shooting gallery, and the Straw King.
- **The Far Shore**, east, where the road runs out. A sandcastle you can blow a new door in, deckchairs that fold, a shipwreck with a loose boom, bears who tunnel through the sand, and a Captain at the end of the pier.
- **The living room.** A Christmas tree tall enough to climb, carolers whose song mends the others, and the Nutcracker, who runs on clockwork and runs down.

**The Arena.** Eight waves in the workshop, ending with Big Red. After each one, pick one of three odd upgrades: parries that throw buttons, hugs that burst into stuffing, bears in the stands who pelt the others. No two runs are alike.

Choose Normal or Lethal on the title screen for either one.

## Fighting

- **Blue star:** parry it for a big opening. You can dodge it too, but that opens no counter. Some of these attacks come in strings, with a small extra star for every blow still to come. A parry stops the whole string.
- **Red cross:** dodge only.
- **Two parries:** right on the beat, a parry breaks their guard and slows time for a big counter. That frees a small or a tired bear, and leaves a fresh one reeling with not much left. A little early, it turns the blow aside: you take no damage, half their guard goes with a crack, and the bear stumbles past, doubled over, for about a second. That is time for two cuts. A cracked bear sags and its bar blinks: one more parry, or a heavy in the right stance, breaks it.
- **One thing at a time:** a bear is guarding, swinging or reeling, and never two of those at once.
  - *Guarding,* it stops your cuts, and they wear its guard down. After a few it beats your weapon away with a loud clang, and an answer follows about a second later. You can guard, parry or dodge almost at once.
  - *Swinging,* it cannot guard. Any hit stops a plain swing. A bear that glows blue only stops for a heavy or a parry. A bear that glows red stops for nothing but a broken guard. Bosses are not stopped by lights at all.
  - *Reeling,* it can do nothing, and your next cut goes deep. Then it hops clear and guards again. Cut the same bear's swings off too often and it comes back with a blue one.
- **Heavies:** three different ones in a row, each quicker to follow than the first. They wear guards down, and a fully charged one does it best, but no single heavy breaks a sturdy bear's fresh guard. Quick heavies, one after another into the same guard, are beaten away and answered with a red attack: dodge it, then go back in. Throw nothing but heavies and another bear comes in from the side as well.
- **The circle:** bears stand round you and step in one at a time. The longer you wait, or the more you run, the tighter the circle gets, until two come together. A perfect parry, a guard broken with the help of a parry, or freeing a bear pushes them back. Heavies draw them in: each one in a row tightens the circle a little, and a guard broken by heavies alone calms nobody. Throwers and marksmen shoot sooner at somebody who keeps winding up.
- **Warnings:** a bear starting a red or blue blow takes on a glow of that colour. The star means *now*: it shows the same time before every such blow (`see` in `DIFF`: about half a second on Lethal), so dodging red or parrying blue the moment you see it is always right. Wind-ups are never so short that the star has no time to show (`warn`), whatever the boss phase or Arena round.
- **Heavies and red blows:** no bear begins a red blow while you wind up a heavy, and one that begins as you let go (or up to a quarter of a second before you pressed) keeps its star back until your blow has gone by. So one heavy never costs you the chance to dodge. Pressing heavy again at a bear that is already glowing, after the clang of a heavy turned aside, or holding a full charge for long, is at your own risk.
- **Throwers and marksmen** stand well back (8 to 9 m where there is room), behind the shoulder of a friend, and back away slowly when you get past. A thrower's paw glows and a note rises before it lets go. A marksman's aiming line follows you, then turns white and stays put just before the shot. Nobody shoots from off screen, and only one at a time. Dodge the shot, parry or cut it back, or break through the line: they have weak guards. All of this lives in `js/range.js`.
- **Turns:** every bear goes round its moves in a fixed order, and its guard is up again as soon as a swing has gone by. Only a red attack that misses leaves it open for a moment.
- **Playing safe:** guards mend quickly when you neither cut nor parry for a few seconds, so dodging keeps you whole but never wins.
- **Finishes:** a light cut that frees a bear flows into a short finish: a spin, a kick, a tap on the nose, and others for each weapon. Dodge or parry and it lets go at once. The long scenes are kept for counters that settle it, and now and then for the last bear standing.
- **No glint:** parry it for a big opening, or guard. A dodge works too, but it has to be late (bears follow an early one). A perfect one earns a small counter, a plain one earns nothing.
- **Heavies** drain the gold guard bar, hardest on the nearest bear (or the one you are locked on to). Once it breaks, switch to lights: they go much deeper, and a fresh bear takes two to four of them (a few more on Normal). Be quick, because it gets its guard back in about two seconds.
- **Heavies chain:** each stance and weapon has three different heavies that follow on from each other, and you can mix them with lights. If you only swing heavies, the bears beside and behind you start answering them.
- **Standoffs:** hold light attack, and let go when the bear lunges.

| Stance or weapon | Best against | Feel |
| --- | --- | --- |
| Needle | Brawlers, swordsbears | Fast and straight, with the easiest perfect parry |
| Ribbon | Throwers, small quick bears | Wide cuts on quicker feet |
| Thimble | Mallets and shields | Slow and crushing, and blocking costs half |
| Twin needles | Anyone alone | Very quick, short reach |
| Giant scissors | Big bears | Slow, wide and heavy |
| Nana's hatpin | Throwers, small quick bears | The longest reach. The point does the work and the shaft does not |
| Button slingshot | Lures and hats | Leads bears away, and dazes them with a hit to the head |

## Sneaking

Every red bear is a friend who can be freed with a hug, if you reach them unseen.

- Crouch to be quiet. Tall grass and heaps of yarn hide you.
- An eye over a bear fills as they notice you. Break line of sight before it does.
- Drop from a ledge onto the bear below, or shoot a button at a wall to draw one away.
- **Stuffing** decides how you fight. Choose one of five at any sewing kit once the first camp is free, and change it whenever you like: buckwheat (parry, then hit back hard), goose down (dodge and drift round behind them), loose buttons (buttons fly at the next bear), lavender (drowsy bears and quiet hugs) or cinnamon (the more you hit, the faster you get). Each one costs you something, and each has two seams where you pick one thing or the other.
- Buttons from freed bears open seams and buy skills. The Quiet branch is all sneaking: chained hugs, pulling bears off ledges, lavender that puts them to sleep.
- Health, quicker paws and stronger thread come by themselves as you free places.
- Patches are hidden around the house. You can wear two.
- After a camp is free, take it on again from a sewing kit for its rosettes.
- **Night watch:** hold a freed camp through seven waves, with its tricks laid out again and an odd upgrade after each wave. The last visitor is somebody you know.
- **Camps call for help.** Eight or more bears live in most of them, with a few awake at first. If somebody raises the alarm, more come running. In twelve camps a last group turns up when you think it is over. If nobody heard you, they walk in unaware.
- Every camp has a trick of its own. Look for the bell, the buckets, the books, the beehive, the springy toadstools, the searchlight and the cannon.
- **Yarn** swings you from hoops, zips you up to ledges and yanks bears down from high places. It only works on a bear standing on a real ledge, and the yarn takes a few seconds to wind back in.
- Bluebeary is all smiles until a fight starts.
- Out in the house: a toy train to ride or rob, wandering duelists, and presents that may not be presents.

## Finding your way

- **Out in the country:** five cubs still hiding from a game nobody called off, six letters in bottles along the tide line, hoops under balloons to swing across the valleys, and somebody who has always wanted to see the sea.
- **Golden thread** drifts by to show the way when nothing is happening.
- **Inside the walls** there is another way round. A grille in the laundry opens onto it. Two more ways out, to the workshop and the dollhouse, can only be opened from the far side first, and then they stay open.
- **The map** marks camps, friends, sewing kits and how many golden buttons are left in each room.
- **A ladybird** turns up now and then. Follow it to something hidden.
- **Ribbon stands** are a quick test of timing. Cut the ribbons in order for buttons and extra slingshot shots.
- **The bear market** opens in the Hollow, inside the walls. A stall sets up as you free more bears, selling hats, sashes, honey buns and rumours of where golden buttons are hidden.
- **Freed camps are lived in.** Come back later and the bears are dancing, napping, sweeping and throwing snowballs. Say hello: it is a hug, a high five or a twirl, depending on the bear.
- **Tell it again:** after the ending, start the story over at dawn with everything you have learned. The bears have been practising.
- **The notice board** in the workshop has nine posters, each for a red bear with a name and a trick: one who steps back from quick cuts, two who swing in turn, one who only pretends to give up, one who digs. Take a poster down, then go and find them. Bring all nine home for a hat.
- **Chapters.** Start the story further in from the title screen: after the Till, at the way up to the rest of the house, before Big Red, or the morning after.
- **Quiet spots** are nine cushions with a view, in the house, the garden and out in the country. Sit down, choose three lines for a poem, and leave with a hat. Hats are in the Patches tab, and the market sells three more.
- **Sashes** are earned with rosettes, ribbon stands and golden buttons. Tie one on in the Patches tab.
- **Photo mode** is in the pause menu, with poses and faces.

## Controls

| Action | Keyboard and mouse | Controller (Xbox / Steam) |
| --- | --- | --- |
| Move | WASD or arrows | Left stick |
| Light attack | Click or J | X |
| Heavy attack (hold to charge) | Right click or K | Y |
| Jump (light attack in the air for a falling cut) | Space | A |
| Dodge (hold to run) | Shift | B |
| Parry (hold to guard) | F | LB / L1 |
| Change stance | R, wheel, or 1 2 3 | LT / L2 (tap), or the d-pad |
| Lock on | Tab | Right stick click |
| Switch target | Flick the mouse, or T | Flick right stick, or View |
| Comfort Crush | Q | RT / R2 |
| Seam Rip | E | RB / R1 with a bear close by, or Y + X |
| Hug, talk, use (story) | E | RT / R2 |
| Throw yarn: swing, zip up, pull (story) | V, or a side button of the mouse | RB / R1. In a fight, jump first, or lock on to a bear up on a ledge |
| Sneak (story) | C or Ctrl | Left stick click |
| Aim the slingshot, light attack to shoot (story) | Hold G | Hold LT / L2 |
| Change weapon (story) | B, or 4 5 | D-pad down |
| Map (story) | M | View, when nothing is fighting you |
| Pause | Esc | Menu |

Touch works too. Buttons can be changed from the pause menu.

## Graphics settings

Open **Graphics** from the title screen or the pause menu. The picture stays live beside the panel, so you can see each change.

- **Auto** starts at High (Medium on touch screens) and lowers resolution, then detail, if the frame rate drops.
- **Low, Medium, High and Ultra** are fixed presets. Changing any single option makes it Custom.
- If it runs slowly, lower resolution and fur first, then floor reflections.

Camera distance, screen shake and text size are in the pause menu.

## Run it locally

There is no build step, but the browser needs a web server to load the files:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## What is in here

- `index.html`, `css/`, `js/`: the game
- `assets/`: models, textures and baked light
- `js/cortao.js`: soft shadows in corners, bounced colour and reflections, worked out on screen. The shadows are a WebGL 2 port of [CORTAO](https://github.com/theagentd/CORTAO) by Daniel Isheden, MIT licensed (the licence is at the top of the file)
- `js/sight.js`: works out which places can be seen from the camera, looking through one doorway after another, so that only those are drawn
- `js/detail.js`: weave, scratches, worn edges and dust on every surface; `js/round.js` rounds off the coarse shapes when the game loads
- `vendor/`: [three.js](https://threejs.org), MIT licensed
- `tools/`: the Python and Blender scripts that made the assets (the source `.blend` is not included)
- To add a part of the house: build it as a function in `tools/regions.py`, list it in `ROOMS` and `PLACE` in `js/region.js`, then give it props in `js/level.js` and bears in `js/camps.js`. List its doorways in `HOLES` in `js/sight.js` (or, if it is outdoors, its edges in `YARDS`), or nobody will see into it from next door
- `dev/view.html`: a pose viewer for the animations

## Credits

This is an unofficial fan game. Bluebeary is a Ty Pluffies character. This project is not made, endorsed or sponsored by Ty Inc.

The ground, wood, plaster, rug pile and evening sky are made from photo scans by [Poly Haven](https://polyhaven.com) (CC0): Forrest Ground 01 and 03, Dry Decay Leaves, Oak Veneer 01, Wood Table Worn, Clay Plaster, Curly Teddy Natural and the Kloppenheim 06 sky, recoloured to suit the game.

The hit and footstep recordings come from Kenney's "Impact Sounds" and "RPG Audio" packs ([kenney.nl](https://kenney.nl), CC0). `tools/build_sfx.py` cuts and layers them into `assets/sfx.mp3`. All other sound is synthesised in `js/audio.js`, and the music in `js/music.js`: a tune for every part of the house, and different players for strolling, sneaking, fighting, resting and each boss.
