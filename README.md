# Recallbox

Flashcards that schedule themselves. Paste a deck, flip cards, and answer Again, Hard, Good or Easy. Cards you know come back less often.

![Recallbox](docs/screenshots/card.png)

## How it works
`src/srs.js` implements the SM-2 algorithm. A correct answer gives intervals of 1 day, then 6 days, then the previous interval times the card's ease factor. The ease factor moves with answer quality and never drops below 1.3. A wrong answer sends the card back to 1 day and counts a lapse. Progress is saved in the browser.

## Tests
The 1, 6 and 15 day sequence, ease changes per quality, the ease floor, lapses, purity of `review`, queue order, deck parsing and its errors, summary buckets and the button previews.

## Run
```
npm test
npm start   # http://localhost:8809
```
Keys: space shows the answer, 1 to 4 grade it.
