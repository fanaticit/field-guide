# Speed runs: ideas to bring more hunters in

Written 26 December 2026. The original plan is in `Speed runs and challenge boards research and proposals.md`; this list is about getting people to visit the rankings and add runs.

## Where things stand

On 26 December, a day after the page was built:

- One run on the whole site, and none on the 10 boards open that week.
- 239 accounts, 126 of them from the last 30 days.

So the first job is to fill the boards. A visitor who finds them empty has little reason to come back.

**Built:** when somebody overtakes a hunter, the game's orange dot appears on their Speed Runs icon and on the challenge it happened in. Opening that challenge clears it and says who beat them.

**Built, 27 December:** Extreme Free Hunts, level 15 and above, Solo and Co-op. They don't change every week, so runs stay useful. Their page shows which hunts nobody has a time for.

**Built, 30 December:** Limited-time events, starting with When Lightning Trembles (Zinogre). Past events stay on the site, so hunters can still watch and add runs. Add each new event in the admin panel, under Speed runs.

**Built, 30 December:** telling visitors about them.

- The home page has a panel for the current event, or this week's Arena when there is no event.
- A small invite beside the Speed Runs icon replaces the one that asked for feedback. It shows during an event, on pages for reading, from a visitor's third page. "Remind me later" waits 3 to 5 more pages and closing it waits until the next day. It stops once they have a run in the event, or turn off Speed Run Notifications in their settings. The rules are in `src/lib/runInvite.ts`.
- The same card asks "Used this build in a hunt?" after a hunter saves a new build, with the build already linked in the form.
- Each event shows its own picture. Run `tools\export_event_banners.bat` for a new one.

**Next, by hand:** Brian adds a run of every type to start the boards off.

## Ideas, in suggested order

### 1. Tell admins about new runs

A count on the Admin icon when a hunter adds a run, clearing when an admin opens the Speed Runs tab. The first reason for wanting a notification was to know when new players upload, and it also helps catch bad runs early, because nobody approves them first.

### 2. Featured videos

A good video on each empty board, credited to its creator and kept out of the rankings.

- Makes a board useful before anyone has added a run.
- Gives creators a reason to share the page.
- Ask the creator first, and take a video down if they want it removed.

### 3. New boards and new runs for everyone

The orange dot could also mean "there is something new here", with a "Clear all" button.

- Count new boards as well as new runs, so something appears every Monday even in a quiet week.
- Remember what has been seen in the browser, as the overtaken dot does, so no extra user data is stored.
- It should look different from being overtaken, or that message loses its force.
- Wait until runs arrive regularly.

### 4. Share cards

An image for each run, such as "1st, Zinogre, 3:12", for Discord, X and video end cards. Every runner then advertises the site.

### 5. A weekly Arena guide page

One page per week with the monster, the set adventurers, the target times, the best video and short tips. Hunters look for this every week, so it is probably the best way to reach people who don't know the site.

### 6. "Used in a 1st place run" on builds

A label on Community Builds that links to the run. It leads people who already use the builds to the rankings.

### 7. Goals for ordinary hunters

Profile badges for a first run, a first S rank, and an S rank in every challenge. Most hunters won't reach 1st place, so they need something they can reach.

For hunters who are still new, a filter by Hunting Power would do more than boards for the easier Extreme Free Hunts (below level 15). Experienced hunters would hold every place on those with gear far above the monster's level. A run already stores its Hunting Power, but filling it in is optional.

### 8. Monthly champion

A badge on the profile of the fastest hunter in each challenge every month. It costs nothing and rewards the top runners without a cash prize.

### 9. Monthly prize draw

One winner picked at random from everybody who added a valid run that month.

- **Random, not fastest.** A prize for the fastest time invites faked videos and arguments, and most hunters would assume they can't win.
- **Start it once the boards look active**, so the prize brings people to something worth seeing.

### 10. Weekly Discord post

The new boards and last week's winners, posted every Monday.

## Before announcing a prize

This is not legal advice.

- **The prize itself.** No official voucher for the game was found. The top-up shops found are third parties. [Elitedias](https://elitedias.com/en/games/monster-hunter-outlanders) credits the player's account directly and has no code to give away. [LDShop's Global coin page](https://www.ldshop.gg/top-up/monster-hunter-outlanders-gp.html) asks for the account password, so avoid it. An app store gift card for the winner's own country is safer.
- **UK advertising rules.** Entry must be free. Show the closing date, how to enter and what the prize is from the start. Keep proof that the pick was random, or have somebody independent oversee it. Aim to deliver within 30 days. See the [ASA's guide to prize draws](https://asa.org.uk/advice-online/promotional-marketing-prize-draws.html).
- **Winners abroad.** Other countries have their own rules, so decide which ones can enter.
- **Age.** Consider making it 18 and over.
- **The publisher.** Read the game's [creator guidelines](https://monsterhunteroutlanders.com/en/news-monster-hunter-outlanders-creator-guidelines-mobile.html) for anything about prizes. Their full text couldn't be read when this was written.
- **Personal data.** Ask only the winner for a player ID or country, and delete it once the prize is sent.

## How to tell if it's working

- Runs added each week, and by how many different hunters.
- Open boards with at least one run.
- Hunters who come back after being overtaken and add a better time.
