# TIMEOUT! — design notes (v5.3)

**One line:** you're the coach, you draw the play, your players do what they are like instead, and when somebody shouts for help you stop time and draw again.

Mouse only. Three rounds. An ordinary play takes about a minute and a half. The slowest one possible, with every clock used up and every timeout taken, stays under three minutes (a test checks it). The game ends with tomorrow's front page about *your* match, and you can take it home on your phone.

## The timeout

There is one per round, and it is the heart of the game.

- **They call you.** Up to two and a half seconds before a player would be lost (less when it happens right after the start), that player shouts COACH!!, a red ring shows who it is, the run slows down and the sign says HELP! CLICK = TIMEOUT! If nobody clicks, the next one who gets into trouble calls too, as long as there is still time to do something about it.
- **One click anywhere** and everybody stands still. Pressing on a player also takes hold of that player at once, so the natural move (*grab him!*) is the right one.
- **The whistle works.** While time stands still, the crosses show who is going to be lost, where and why (ANGRY CAUGHT, 2 BOWLED). They are not a guess: the game is played ahead on a copy, guards, balls and dog included, and a test compares the crosses with what really happens. The coach draws until no cross is left: NO X = NOBODY GETS LOST. GO!
- When time runs on, the players listen for two and a half seconds (no habits), sleepers wake up, and the guards need a moment to understand what happened. Without that, a good idea often came too late.
- **The whistle alone never makes it worse.** Sometimes a habit is what saves somebody: the hungry one walks around the guard because of a donut. If the whistle would take that away, it takes hold only with the first new line.
- **A call can always be answered.** In 242 calls out of runs with careless lines there was a new line every time that brought the caller home, or at least past this danger. The first idea that works is most often the obvious one: towards the nearest buddy.
- Ten seconds, then the run goes on by itself.
- The first words are the goal and what to do: GET THEM HOME! DRAW A LINE FOR EACH PLAYER. Then a hand shows how.
- The title screen shows the timeout: a run that goes wrong, the call, the whistle, the crosses, two new lines, and more of them get home.

## Rules (all on screen, nothing to read beforehand)

| Situation | Result |
|---|---|
| No line | nobody runs without one: they stay at the start and ask WHAT ABOUT ME? (No line at all when the clock is over: they make something up) |
| Alone | the player follows their own habit, and a guard who sees them catches them |
| A pair | they keep each other in line, and a guard who touches them goes flying |
| Three or more together (from round 2) | the bowler aims, and they all go down like pins |
| On the bowler's lane (from round 2) | he rolls a ball down it every three seconds; only the angry one kicks it back |
| Inside the dog's circle (round 3) | bitten, pair or not |
| The hungry one and a donut | runs to it whoever is beside them, gets BIG and runs over everybody. Even the dog hides |

The first three are cards at the top of the screen, and they stay there during the run. When one of them happens for the first time, its card comes out big, on the side where nothing is going on. After a round that lost somebody, one line says why and what to try. It looks at what this very player went through, so nobody is told to do what they just did.

The five habits, printed next to each player: the show-off stops to emote, the scared one runs from guards, the angry one charges at them, the sleepy one goes AFK, the hungry one eats a donut and gets BIG.

- **Colours and shapes while planning.** A green ladder: a pair. Crosses and broken rungs: too many, the ball's lane or the dog. Small white dots: alone. The shapes differ as well as the colours, for people who cannot tell red from green.
- Habits have a good side too: guards stop to photograph a pose, the angry one sends the ball back into the bowler, a sleeper is dragged home by a buddy.

**Each round teaches one thing and the next one breaks it.**

1. *Two are strong, one alone is in trouble.* The hand shows how to pair two players and says nothing about the third: ANGRY IS ALONE. WHAT COULD GO WRONG? Sent straight ahead, the third one gets into trouble on more than nine fields out of ten, calls for help, and that is where everybody learns the timeout.
2. *Too many together are pins.* The bowler comes in. Two pairs off his lane bring all four home on all 96 fields.
3. *Five are two pairs and one left over*, and the dog sits where most of the squad ran in round 2. The card before the round says HUNGRY + DONUT = BIG! EVEN THE DOG HIDES. Points count double.

- A line can be taken hold of anywhere and drawn again from there. It is finished when it reaches HOME.
- The clocks (18, 22 and 28 seconds) start with the first line, or after ten seconds in the first round and five in the others. So there is time to look. The clock alone decides when the run starts: whoever draws and then takes the hand off the mouse loses nothing.

**Points.** 100 for each player who gets home. Guards sent flying pay 20, 40, 60 … within one round, so a plan that meets them on purpose is worth more than one that sneaks past. 200 and a bonus for time if the whole squad gets home. The clock of the bonus stops when the last one is home, not when the last ball has rolled off the field. The last round counts double. Stars on the front page: 1500, 2300, 3000 and 3600 points. Five stars is about the best quarter of the simulated coaches below.

## For the people watching

- The players talk back: about the line while it is drawn, while the coach thinks, and during the run when a buddy says no.
- One speech bubble at a time, or one and its answer. The coach always makes a face but shouts only at the big moments.
- Bonks count up (TEAM BONK +20, DOUBLE BONK +40 …). Close-ups appear in a low strip on the side where fewer players are. Slow motion for the moments worth seeing.
- When everybody is home, the squad throws the coach in the air.
- *The Daily Whistle*: the headline comes from what really happened, with a photo taken at that moment. A perfect day has four different headlines, never the same one twice in a row.
- `board.html` is the second screen: the ranking on one half, the latest front page on the other. It reads the same browser storage, so it needs a second window on the same machine and no network. Opened as plain files this works in Chrome and Edge. Firefox and Safari may keep the storage of every file apart (not tested): there, serve the folder locally, for example with `python3 -m http.server`.

## The front page goes home with the coach

On the front page the coach holds up a card with a code: TAKE IT HOME. A phone that reads it opens the
same page, photo included, ready to be saved or shared. The second screen shows the code of the last
coach too, so nobody has to block the machine for it.

- **Nothing is uploaded.** There is no server, no account and no picture on the way. The code holds the
  address of `take.html` and, behind the `#`, a ticket of about 100 characters (113 at most): headline, name,
  score, rank, stars, date, and who stood where on the photo in which pose. The phone draws the page again from that.
  What stands behind a `#` is not even sent to the host.
- The ticket is packed bit by bit (`js/ticket.js`) and carries a checksum. A damaged one says THE DOG ATE
  THIS PAGE and offers a new game.
- The code itself (`js/qr.js`) is made in the game, without a library. Claude Code read every
  size and pattern it can produce back with another program (OpenCV): 82 of 82. Junie's own check during its
  task had been 93 of 93.
- The card is only shown when a phone can reach the page: the game is served from a public address, or the
  operator has written that address into `<meta name="site">` of `index.html` and `board.html`, for a booth
  that runs from files. Otherwise there is no code, only the button KEEP THIS PAGE, which opens the page in
  a new tab on this machine.
- The front page stays for 45 seconds when there is a code, instead of 25: time to get a phone out.
- The entrant read the code from a real screen with a real phone on 30 December 2026, and the page opened. They also saw
  something cut off at the right edge. Looking for it, Claude Code found that the game itself, opened on a phone with
  Android, ran over the edge of the screen: there `innerWidth` counts the canvas for as long as that is too wide. Both
  screens now ask the document for the size of the window, and a test holds them to it.

## Booth behaviour

- Every coach gets a funny name (COACH WAFFLES), so nobody types and everybody finds themselves on the second screen.
- **Everybody who plays within the same hour gets the same fields.** Scores can be compared, and the queue learns by watching. In round 3 the dog, and with him some guards, depend on where this squad ran before.
- Two clicks anywhere start a game: the first shows how to play, the second begins. Clicks in the first 0.8 s of planning are ignored, and GO needs at least one line, so nobody skips the game by clicking fast. If somebody still has no line, GO asks once.
- **Somebody walks away in the middle.** After 20 seconds without the mouse and without a line the screen asks STILL THERE? and eight seconds later the machine is free again. A run that is going on is finished first. The next person who finds a game in round 2 or 3 can press NEW COACH? START OVER. It asks SURE? once, so that nobody loses a good game to a slip of the hand.
- After the front page the title comes back by itself, and after 5 s any click starts the next game (except one on the card or on KEEP THIS PAGE, which opens the page).
- Keys for the operator: F full screen, M sound. Hold R for 2 s to go back to the title from anywhere, hold it on the title for a new day.
- Scores are per calendar day. Damaged saved data is ignored.

## Balance, measured

One game per row on each of the 96 fields that are played. Points are the average of a whole game. "With timeouts": one per round, called 0.7 s after the shout, with up to three ideas for new lines while looking at the crosses.

| How the coach plays | Points | With timeouts | Home in round 1 / 2 / 3 without |
|---|---|---|---|
| no line at all | 0 | 0 | 0 / 0 / 0% |
| everybody together, middle | 871 | 949 | 100 / 0 / 6% |
| straight ahead one by one | 949 | 1782 | 38 / 30 / 34% |
| five lines side by side (all crossed) | 1292 | 1617 | 100 / 3 / 26% |
| everybody along the emptier edge | 1462 | 1831 | 95 / 23 / 44% |
| everybody in single file on one free lane | 1677 | 2062 | 87 / 47 / 51% |
| neighbours in pairs, without looking at the field | 1750 | 2479 | 67 / 79 / 44% |
| one drawing learned by heart (four tried) | 1840 to 2222 | 1976 to 2394 | 100 / 86 to 91 / 16 to 50% |
| pairs that keep off the ball's lane and away from the dog | 2174 | 2687 | 67 / 100 / 59% |
| the same, and the one left over follows later | 2934 | 3135 | 94 / 100 / 81% |
| **as the game teaches it: a pair, two pairs, two pairs and the donut** | 3096 | 3488 | 67 / 100 / 98% |
| best of 40 random plans | 3471 | 3493 | 100 / 100 / 93% |

**Simulated people** draw a few plans in their head, misjudge them, and pick the best one. Median of a whole game, and how often the whole squad gets home in round 1 / 2 / 3:

| | without | with timeouts | everybody home, with |
|---|---|---|---|
| hasty | 2403 | 2873 | 99 / 71 / 31% |
| ordinary | 2573 | 2996 | 97 / 85 / 42% |
| goes for the bonks | 2871 | 3265 | 91 / 90 / 60% |
| careful | 2988 | 3544 | 97 / 98 / 59% |

**Can one drawing be learned by heart?** Partly. A search through 729 drawings for round 2 and 3375 for round 3, all blind to the field, gives: in round 2 the best one brings everybody home on 81% of the fields (two pairs through the middle, one after the other), in round 3 the best one on about half of them (51% when the dog lies at the edges, 49% when he lies in the middle). Four such drawings are in the table above. Without timeouts all of them stay below an ordinary coach who looks. The fields were chosen again for v5.1 because one drawing had solved round 2 on 98% of the old ones.

**The fields** (`js/fields.js`) were picked by simulation out of 1308 candidates. Each one kept has these answers: two neighbours together get home in round 1 and the third one can be saved after the call, two pairs beside the lane bring everybody home in round 2, and in round 3 two pairs plus the donut work wherever the dog sits. The ball's lane runs along the top, through the middle or along the bottom, on 32 fields each. Sets on which the simulated people earn much more or less than on the others were dropped, so that the hour does not decide the ranking.

What earlier versions got wrong, found by measuring and by outside reviews (separate AI agents that had not seen the making of the game, no people):
- v1: one bunch of five beat everything.
- v2: the green lines recommended plans that lost.
- v3: a red bunch still paid off in round 3, and nobody could see why they had lost.
- v4: the hand showed a pair and said nothing about the third player, and then the coach told people to draw the pair they had just drawn. Players without a line ran anyway. Three red pins were called buddies.
- v4.1: whoever drew their lines and then waited was thrown back to the title after 20 seconds. Nothing could be done once the run had started. The title screen stopped moving after two and a half minutes if nobody had played yet.
- After somebody played it without knowing any rule: **a click on the title shows how to play first** (`js/how.js`), three small films without words. They wait for a click.
- v5.2: a whistle after which nothing new was drawn cost somebody who would have got home without it in 103 of 811 moments. And the bonus of a full squad went down again while a last ball was still rolling. Both were found by the second pair of eyes that wrote `tests/promises.test.js`.
- v5.1: the photo of the front page was taken a number of *frames* after the big moment, so on a slow screen it showed an empty field. Now it goes by time (a test compares 30, 60 and 144 pictures per second).
- v5: **the timeout hardly helped.** The danger was visible only 0.4 seconds before it was too late, and the forecast in the pause left out what the guards and the ball would do. Ordinary coaches got everybody home in round 3 in 33% of the games without it and in 30 to 36% with it. The game advertised the donut, but the plan with it brought everybody home in only 16% of the games. The upper quarter of all scores lay within 46 points. An abandoned game blocked the machine until its clocks had run out.

These are simulations. Whether it is *fun* has to be judged by people playing it.

## What it has to do with esports

It is the coach's job in a minute and a half: read the map, give everybody a role, and spend the one tactical timeout when somebody calls. Go in pairs so that nobody dies alone, do not bunch up when the other side has something that hits an area, do not run the same route twice, and know what each of your players does under pressure.

## Files

`js/core.js` rules, 60 steps per second, same input = same result · `js/fields.js` the fields · `js/demos.js` the runs on the title · `js/how.js` the films that show how to play · `js/news.js` headlines · `js/press.js` the photo and the ticket of the front page · `js/ticket.js` packs it into letters · `js/qr.js` the code · `take.html`, `js/take.js` the page on the phone · `js/store.js` scores and names · `js/art.js` drawing · `js/sfx.js` sound (synthesised) · `js/app.js` scenes and input · `js/board.js` second screen · `tests/` run with `npm test` (97 tests).

Address options for checking: `?start=play`, `?auto=5&start=play` (plays one game by itself, saves nothing), `?seed=12`, `?mute=1`, `?site=https://...` (from files and on localhost only: shows the code for that address).
