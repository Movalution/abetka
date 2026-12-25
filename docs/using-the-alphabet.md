# Using the alphabet in a tool

For anyone, person or AI agent, building a converter, a browser extension or another tool that writes
Ukrainian in the Movalution Latin alphabet. Nothing else in this repository is needed for that.

The alphabet is one file, `abetka.json`. Its `map` gives the replacement for each character:

```
https://raw.githubusercontent.com/Movalution/abetka/HEAD/abetka.json
```

## Rules

1. **A character that is not in `map` stays as it is.** That includes Ukrainian letters: a letter
   without a replacement stays Cyrillic. The community chooses the replacements one by one, so a text
   may come out mixed, and an empty `map` is a valid alphabet, not an error.
2. **Never fill the gaps yourself.** Do not take replacements from another romanization, from
   `MANIFESTO.md` or from `data/letters/`: those are examples and proposals, not decisions.
3. **Read `map` from the file, do not copy it into the code.** The alphabet changes, and the tool must
   follow it without being rewritten. Keeping the last downloaded file for offline use is fine.
4. **Normalize the text to Unicode NFC first.** `ї` and `й` can also be written as two characters, and
   `map` has them as one.
5. **In a word in capitals, the whole replacement is in capitals.** `map` gives a capital letter the
   form for the start of a word (`Ї` → `Yi`). When the character before or after it is a capital too,
   write `YI`.
6. **Replace each character once.** A replacement may itself be a Ukrainian letter, when the community
   replaced one letter with another. Do not convert the result again.

## Example

```js
const isCapital = (char = '') => /\p{Lu}/u.test(char)

export function convert(text, map) {
  const source = text.normalize('NFC')
  return source.replace(/\p{L}/gu, (char, index) => {
    const replacement = map[char]
    if (replacement === undefined) return char
    const inCapitals = isCapital(char) && (isCapital(source[index - 1]) || isCapital(source[index + 1]))
    return inCapitals ? replacement.toUpperCase() : replacement
  })
}
```

What it gives with a made-up map `{ "ї": "yi", "Ї": "Yi" }`:

| Text | Result |
| --- | --- |
| `їжак` | `yiжак` |
| `Їжак` | `Yiжак` |
| `КИЇВ` | `КИYIВ` |

All 33 letters of the Ukrainian alphabet, in order, are in `data/uk-cyrl.json`.
