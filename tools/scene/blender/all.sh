#!/usr/bin/env bash
# Every picture the scene needs, one after another: all.sh [only-names-matching]. About 45 minutes on an RTX 3070 Ti.
set -u
cd "$(dirname "$0")"
export Q=93
exec 9> ../raw/work/all.lock; flock -n 9 || { echo "another all.sh is at work"; exit 1; }
COSTLY=hole,ball,sword,ensign CLEAN=stove,sword,ensign H=lantern0,lantern2,sky,hole N=candle,lantern0,lantern1,lantern2,hole,stove
one() { [[ "$2" =~ ${ONLY:-.} ]] || return 0; echo "== $2 $(date +%T)"; ./make.sh "$@" 2>&1 | grep -v PLATES; }
ONLY="${1:-}"
[ "${1:-}" = "" ] && one lantern lantern "" 256 1 "" stove,sky,hole,lantern0,lantern2
one wide  evening-costly       $COSTLY 160 1 $H stove
one hole  evening-hole-costly  $COSTLY 192 1 lantern0,lantern2 stove
one paper evening-paper-costly $COSTLY 144 1 $H stove
one paper evening-fold-costly  $COSTLY,fold 128 1 $H stove
one paper evening-wax-costly   $COSTLY,shut,wax 128 1 $H stove
one paper evening-sealed-costly $COSTLY,shut,sealed 128 1 $H stove
one paper evening-cover-costly $COSTLY,cover 128 1 $H stove
# The days when nobody was boarded: no ensign and no sword. Only the wide view shows either; the near ones and the mornings serve as they are.
one wide  evening-costly-none  hole,ball,stove 160 1 $H,stove
[[ evening-costly-none =~ ${ONLY:-.} ]] && python3 lend.py evening-costly-none evening-costly stove coals
one wide  evening-clean-none   stove 160 1 $H,stove hole
one wide  morning-costly       patched,ball,day,come 160 1 "" $N
one paper morning-paper-costly patched,ball,day 144 1 "" $N
one wide  evening-clean        $CLEAN 160 1 $H,stove hole
one paper evening-paper-clean  $CLEAN 144 1 $H,stove hole
one paper evening-fold-clean   $CLEAN,fold 128 1 $H,stove hole
one paper evening-wax-clean    $CLEAN,shut,wax 128 1 $H,stove hole
one paper evening-sealed-clean $CLEAN,shut,sealed 128 1 $H,stove hole
one paper evening-cover-clean  $CLEAN,cover 128 1 $H,stove hole
one wide  morning-clean        day,come 160 1 "" $N
one paper morning-paper-clean  day 144 1 "" $N
# The inn over the harbour (shots/inn.py): one room for every hour, its panes left open for the page's harbour; then the ways the talk ends.
export SHOT=inn Q=92
one wide   inn-wide        ""    96 1
one window inn-window      ""    96 1
for how in first hurt flag step stay; do one wide "inn-wide-$how" $how 96 1; done
# The admiral's great cabin (shots/flagship.py): with his shadow in it, before and after the orders are on the table. He is laid in by the page (../unreal/sat.sh).
export SHOT=flagship
one wide flagship-wide        man        112 1
one wide flagship-wide-orders man,orders 112 1
echo "ALL DONE $(date +%T)"
