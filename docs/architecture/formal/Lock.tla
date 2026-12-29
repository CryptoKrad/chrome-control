------------------------------ MODULE Lock ------------------------------
\* The lock of chrome-control.mjs: a folder `dir` with a file that names its holder (`own`). A holder may have died and
\* left both behind ("z" at the start). Each action is one file-system call. `New` picks the corrected takeover.
\* Left out: a folder with no name in it is taken over after 60 s. The model assumes that no live process needs 60 s
\* between two calls, so for a live process that folder is simply busy.
CONSTANTS Procs, None, Dead, New, CanCrash, Asks
VARIABLES dir, own, gone, pc, seen, alive
vars == <<dir, own, gone, pc, seen, alive>>
Init == /\ dir = TRUE /\ own = Dead
        /\ gone = [p \in Procs |-> None]      \* the name a process moved aside, inside the folder
        /\ pc = [p \in Procs |-> "try"] /\ seen = [p \in Procs |-> None] /\ alive = Procs
Go(p, at) == pc' = [pc EXCEPT ![p] = at]
Up(p) == p \in alive

Mkdir(p) == /\ Up(p) /\ pc[p] = "try" /\ ~dir /\ dir' = TRUE /\ own' = None
            /\ Go(p, "name") /\ UNCHANGED <<gone, seen, alive>>
\* the holder writes its name; the new lock writes only where no name stands
Name(p) == /\ Up(p) /\ pc[p] = "name"
           /\ IF dir /\ (~New \/ own = None) THEN own' = p /\ Go(p, "hold") ELSE own' = own /\ Go(p, "try")
           /\ UNCHANGED <<dir, gone, seen, alive>>
Look(p) == /\ Up(p) /\ pc[p] = "try" /\ dir /\ own # None /\ own \notin alive
           /\ seen' = [seen EXCEPT ![p] = own] /\ Go(p, IF New THEN "aside" ELSE "rm")
           /\ UNCHANGED <<dir, own, gone, alive>>
\* the old takeover: the whole folder goes, whoever holds it by now
Rm(p) == /\ Up(p) /\ pc[p] = "rm" /\ dir' = FALSE /\ own' = None /\ gone' = [q \in Procs |-> None]
         /\ Go(p, "try") /\ UNCHANGED <<seen, alive>>
\* the new takeover: move the name aside, look at it, and put it back when it is not the dead one
Aside(p) == /\ Up(p) /\ pc[p] = "aside"
            /\ IF dir /\ own # None
               THEN gone' = [gone EXCEPT ![p] = own] /\ own' = None /\ Go(p, "check")
               ELSE UNCHANGED <<gone, own>> /\ Go(p, "try")
            /\ UNCHANGED <<dir, seen, alive>>
Check(p) == /\ Up(p) /\ pc[p] = "check"
            /\ IF gone[p] = seen[p] THEN Go(p, "name") /\ UNCHANGED own
               ELSE /\ Go(p, "try")
                    /\ (IF gone[p] # None THEN own' = gone[p] ELSE UNCHANGED own)
            /\ gone' = [gone EXCEPT ![p] = None] /\ UNCHANGED <<dir, seen, alive>>
\* the folder is renamed away and then deleted: for the others it goes in one step. `Asks` is the version before
\* 2026-12-29: it let the lock go only when the file named it, and another process may hold that name aside just then
Release(p) == /\ Up(p) /\ pc[p] = "hold" /\ Go(p, "done") /\ UNCHANGED <<seen, alive>>
              /\ IF Asks /\ own # p THEN UNCHANGED <<dir, own, gone>>
                 ELSE dir' = FALSE /\ own' = None /\ gone' = [q \in Procs |-> None]
\* a live holder's name that a process moved aside before it died is put back by the next one that looks
Restore(p) == /\ Up(p) /\ New /\ pc[p] = "try" /\ dir /\ own = None
              /\ \E q \in Procs : q \notin alive /\ gone[q] \in alive /\ own' = gone[q] /\ gone' = [gone EXCEPT ![q] = None]
              /\ UNCHANGED <<dir, pc, seen, alive>>
Crash(p) == /\ CanCrash /\ Up(p) /\ pc[p] \in {"hold", "check"} /\ alive' = alive \ {p} /\ UNCHANGED <<dir, own, gone, pc, seen>>
Next == \E p \in Procs : Mkdir(p) \/ Name(p) \/ Look(p) \/ Rm(p) \/ Aside(p) \/ Check(p) \/ Release(p) \/ Restore(p) \/ Crash(p)

OneHolder == \A p, q \in Procs : (p # q /\ Up(p) /\ Up(q)) => ~(pc[p] = "hold" /\ pc[q] = "hold")
\* a live holder's name is in the folder, or in the hand of a process that is about to put it back
Named == \A p \in Procs : (Up(p) /\ pc[p] = "hold" /\ New) => (dir /\ (own = p \/ \E q \in Procs : gone[q] = p))
\* a process that let the lock go is not named by it, now or when a name is put back
GivenBack == \A p \in Procs : (pc[p] = "done" /\ dir) => (own # p /\ \A q \in Procs : gone[q] # p)
\* must be violated: it shows that the lock can be taken at all
NobodyHolds == \A p \in Procs : pc[p] # "hold"
=============================================================================
