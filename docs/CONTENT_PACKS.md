# Content packs

A content pack is a local JSON file that adds guests to a **new** career. Choose it on the last step of the New career screen ("Custom guest pack"). Nothing is uploaded or fetched; the file is read in the browser, validated, and its guests are stored in the save.

Example: [`examples/custom-guests.pack.json`](../examples/custom-guests.pack.json).

## Format (version 1)
```json
{
  "format": "mic-mogul-pack",
  "version": 1,
  "id": "lowercase-dashes",
  "name": "Pack name",
  "author": "Your name",
  "sourceId": null,
  "guests": [
    { "name": "Unique name", "category": "author", "title": "optional", "bio": "optional", "fame": 30,
      "interests": ["modern-history"], "appearanceCost": 0, "isReal": false }
  ]
}
```
- `category`: one of the 23 guest archetype ids (`politician`, `author`, `comedian`, `scientist`, `podcaster`, …; see `content/guests.ts`).
- `interests`: up to 8 theme ids from `content/themes.ts`. Left out, they are generated.
- `fame` 0–100 and `appearanceCost` 0–1,000,000 are optional; other stats are generated from a seeded stream, so the same seed and pack always give the same world, and adding a pack does not change any other generated guest.
- Limits: 100 guests, 200 kB, names up to 60 characters, bios up to 300. Duplicate names are refused; a guest whose name already exists in the world is skipped.
- `politics` and `controversy` are ignored if present.

## Real people
`isReal: true` is refused unless the licensing gate allows that person (see `LICENSING.md`). In this build it never does, so such entries are skipped with a warning.
