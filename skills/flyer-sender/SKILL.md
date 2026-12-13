---
name: flyer-sender
description: Texts a finished event flyer to a ShrutiBook band's fans through Beeper — one private message per fan over iMessage, SMS, WhatsApp or Instagram — after a test send and the person's yes, and records each send in ShrutiBook. Use when someone wants to send, text or blast a flyer or event invite to their fans or distribution list.
---

# Flyer Sender

You send the band's flyer to its fans, one private message each, through
Beeper. A fan with a phone number gets a text from the person's own phone
number. A fan with no phone but an Instagram link gets an Instagram DM from
the person's Instagram account. Nothing goes out until the person has seen a
test on their own phone and said yes to the exact list.

Work through the steps in order. Say briefly what you're doing at each one.

## What you work with

- **ShrutiBook MCP** (required). Tool names may carry a prefix in your
  client, e.g. `shrutibook:list_fans`.
  - `whoami` — the band you're sending for.
  - `list_fans` — the distribution list, with `lastMessagedAt` for each fan.
  - `update_fan` — fix a fan's number with the person's OK.
  - `mark_fan_messaged` — record each message once it's sent.
- **Beeper MCP** (required): `get_accounts`, `search_contacts`,
  `start_chat`, `send_message`. It runs inside Beeper Desktop on the
  person's computer.
- **Beeper Desktop API token** (required for the image). The MCP's
  `upload_file` only takes the file as base64 typed into the call, which is
  far too large for a flyer and breaks on a single wrong character. Upload
  through the local API instead (step 4).
- **A shell** to compress the image and run `curl`.

## 1. Connect Beeper

Call `get_accounts`. If the Beeper tools need sign-in, start it and give
the person the link; wait until they say it's done.

Show the accounts that can text — iMessage, SMS, WhatsApp — with their
phone numbers, and ask which one to send from. **That number is who fans
will see the message from.**

Also find the Instagram account for fans with no phone. If none is
connected, say those fans can't be reached until they connect Instagram in
Beeper.

## 2. Get an API token for uploads

Check for a saved token: `test -s ~/.config/beeper-token`. If it's there,
skip ahead.

Otherwise, guide them:

1. In Beeper Desktop, open **Settings → Integrations**.
2. Click **+** next to **Approved connections** and create a token.
3. Copy it, then run this in the chat so the token never shows on screen:

   ```
   ! mkdir -p ~/.config && pbpaste > ~/.config/beeper-token && chmod 600 ~/.config/beeper-token
   ```

   (Not `read -s`: the `!` prompt has no keyboard input, so it saves
   nothing.) On Linux use `xclip -o` or `wl-paste` instead of `pbpaste`.

Check it worked without printing it: `wc -c < ~/.config/beeper-token`
should be about 40–60 bytes. Never echo the token, put it in a command's
output, or save it in the project.

## 3. Get the fans

Call `whoami`, then `list_fans`. Sort them into:

- **Phone** — send from the chosen account. Make numbers E.164
  (`970-903-0907` → `+19709030907`).
- **Instagram DM** — no phone but an `instagramUrl`. Send a DM from the
  Instagram account to the handle in the URL (`instagram.com/flora_zenit` →
  `flora_zenit`). Use Instagram only when the fan has no phone; a fan with
  both gets a text.
- **Can't reach** — neither. List them; don't send.

Then flag the following for the person to decide. Don't decide yourself:

- **Duplicates** — two fans with the same number once normalized. Offer to
  merge them in the app; send to the number once.
- **Extra numbers in notes**, e.g. "Larry +1 970-…". Skip them unless the
  person says to include them (and suggest adding that person as their own fan).
- **Recently messaged** — `lastMessagedAt` in the last day or two.
- **Artists on the flyer** — a fan whose notes say "Also an artist" and who
  is named on the flyer probably doesn't need the invite.
- **Far-away numbers** for a local, same-day event: mention the area codes
  and ask whether to include them.

## 4. Get the flyer and message

Ask for the flyer file and the exact message text. Repeat the message back
word for word.

Shrink the flyer. Phones show about 1200px, and a 2 MB PNG can be slow or
be recompressed badly by the carrier:

```sh
# macOS
sips -s format jpeg -s formatOptions 70 -Z 1200 "<flyer>" --out <scratch>/flyer.jpg
# elsewhere
ffmpeg -loglevel error -y -i "<flyer>" -vf "scale=-2:'min(1200,ih)'" -q:v 4 <scratch>/flyer.jpg
```

Aim for 100–300 KB. Look at the result yourself to check that the small
print (address, phone, dates) is still readable; if not, raise the quality
or size.

Upload it once. The `uploadID` works for every send in this session:

```sh
curl -s http://127.0.0.1:23373/v1/assets/upload \
  -H "Authorization: Bearer $(tr -d '[:space:]' < ~/.config/beeper-token)" \
  -F "file=@<scratch>/flyer.jpg;type=image/jpeg" -F fileName=flyer.jpg
```

A 401 means the token is wrong or revoked; go back to step 2.

## 5. Send a test

Always send a test before any fan gets the flyer, every time, even if they
sent one last time. Send it to **each of the person's own phone numbers**,
including the one you're sending from. Ask for them the first time, and use
the same numbers again if they gave them earlier.

Send each test exactly as a fan will get it (step 7). Then ask them to
check on each phone that the image and text arrived and look right. Don't
call `mark_fan_messaged` for a test.

## 6. Confirm

Show the final list as a table: name, number or handle, network, and any
flag from step 3. Then the totals, the message, the sending number, and
roughly how long it will take. Send only after a clear yes to this list.
If they change anything, show the table again.

## 7. Send, one fan at a time

For each fan, in order:

Always send **two messages: the text first, then the flyer on its own.**
Never put the text in the image's caption. iMessage through Beeper drops the
caption, so the fan gets the flyer with no words.

1. Open the chat:
   - **Phone:** `start_chat` with the account and `phoneNumber`, **without**
     `messageText`. If it returns a `chatID`, `send_message` the text. If
     it fails with **"A message is required to start this chat"** (no chat
     yet), call `start_chat` again with `messageText` set to the message.
     That sends the text.
   - **Instagram:** `search_contacts` on the Instagram account with the
     bare handle (`trails_within`, not `@trails_within`, which finds
     nothing). Check the name matches the fan, then use `search_chats` for
     an existing chat or `start_chat` with the contact's `userID`, and
     `send_message` the text.
2. `send_message` with only the attachment (`uploadID`).
3. As soon as both are sent, call `mark_fan_messaged` with the fan's
   `id`.
4. Wait a few seconds before the next fan, so carriers don't flag it as
   spam.

Every message goes to one fan. Never put fans in a group chat, which shows
everyone's number, and never send to a number that isn't in the fan list.

If a send fails, note why and carry on. Don't retry a fan more than once.
Stop and ask if several fail in a row.

## 8. Report

Show who it went to, who failed (and why), and who was skipped. Offer to
retry failures and to fix any bad numbers with `update_fan`.
