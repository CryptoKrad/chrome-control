# Two profiles of the same name: what was measured

Measured on 2026-12-07, macOS, Chrome with many profiles, cua-driver 0.24.0. Names are changed here: "Work" stands for
the profile name, "Sam" for a given name.

`windows` listed two windows as windows of the chosen profile. One of them belonged to another profile, signed in to
another Google account. Both profiles had the same name in Chrome, "Work".

| Profile folder | `name` | `gaia_given_name` | `is_using_default_name` | End of the window's accessibility title |
|---|---|---|---|---|
| the chosen one | Work | Sam | false | `- Google Chrome - Sam (Work)` |
| another one | Work | Work | false | `- Google Chrome - Work` |

The values are from Chrome's `Local State` file (`profile.info_cache`). The tool matched a title when its last part was
the profile's name, or ended with the profile's name in brackets. Both titles passed that test.

Chrome makes the last part of the title by one rule (Chromium, `ProfileAttributesEntry::GetNameToDisplay`):
1. The given name of the signed-in account, else its full name. With no account, the profile's name alone.
2. The profile's name in brackets after it, unless the two names are the same (case does not count), or the profile's
   name is one Chrome gave ("Person 1") and no other profile shows the same given name.

Both rows above follow that rule: "Sam (Work)" for the first, and "Work" alone for the second, whose given name is the
same as its profile name.

## What the tool does with that (0.4.2)
- `shownName` gives the name by that rule, and `ofProfile` takes a window only when the end of its title is exactly
  that name.
- `profileOf` names the other folders that show the same name (`twins`), and every command refuses while there is one:
  their windows cannot be told apart, so the person gives one of them another name in Chrome.
- `profiles` prints the name each profile shows.

Each rule has a test with these names as its fixture, and a removal proof in `lab/proofs.py`. Checked live after the
change: `windows` listed only the chosen profile's window.

## Also seen that day
`tab <window id>` refused a window whose active tab was a sign-in page that asked for a passkey. The refusal stays.
Each command of a tab session shows its own tab in that window for a moment, so keys that someone types into the
sign-in page at that moment could go to the address bar of the session's tab. The message now says which window and why.
