#!/bin/bash
# Re-runs every model check against its expected outcome; exits 1 on any difference. A timeout or error is never a pass.
# One row per check: module | label | constants (;-separated) | rule | expect (holds|violated). Twins that must fail
# prove the model can fail; the no-faults row proves the model is not simply broken.
cd "$(dirname "$0")" || exit 2; fail=0
while IFS='|' read -r mod label consts rule expect; do
  case "$mod" in ''|\#*) continue ;; esac
  cfg=".check-$label-$rule.cfg"; meta=$(mktemp -d)
  printf 'CONSTANTS\n%s\nINIT Init\nNEXT Next\nINVARIANT %s\n' "$(tr ';' '\n' <<< "$consts")" "$rule" > "$cfg"
  r=$(timeout 600 tlc -workers 1 -deadlock -metadir "$meta" -config "$cfg" "$mod.tla" 2>&1); rm -rf "$meta" "$cfg"
  if grep -q 'is violated' <<< "$r"; then got=violated; elif grep -q 'No error has been found' <<< "$r"; then got=holds; else got=error; fi
  [ "$got" = "$expect" ] && s=ok || { s=MISMATCH; fail=1; }
  printf '%-8s %-10s %-16s %-20s expect=%-8s got=%s\n' "$s" "$mod" "$label" "$rule" "$expect" "$got"
done <<'ROWS'
Lock|one-command|Procs = {"a"};None = "none";Dead = "z";New = FALSE;CanCrash = FALSE;Asks = FALSE|OneHolder|holds
Lock|old|Procs = {"a","b"};None = "none";Dead = "z";New = FALSE;CanCrash = FALSE;Asks = FALSE|OneHolder|violated
Lock|new|Procs = {"a","b","c"};None = "none";Dead = "z";New = TRUE;CanCrash = FALSE;Asks = FALSE|OneHolder|holds
Lock|new-crash|Procs = {"a","b","c"};None = "none";Dead = "z";New = TRUE;CanCrash = TRUE;Asks = FALSE|OneHolder|holds
Lock|new-crash|Procs = {"a","b","c"};None = "none";Dead = "z";New = TRUE;CanCrash = TRUE;Asks = FALSE|Named|holds
Lock|new-crash|Procs = {"a","b","c"};None = "none";Dead = "z";New = TRUE;CanCrash = TRUE;Asks = FALSE|GivenBack|holds
Lock|asks-file|Procs = {"a","b"};None = "none";Dead = "z";New = TRUE;CanCrash = FALSE;Asks = TRUE|GivenBack|violated
Lock|new|Procs = {"a","b"};None = "none";Dead = "z";New = TRUE;CanCrash = FALSE;Asks = FALSE|NobodyHolds|violated
ROWS
exit $fail
