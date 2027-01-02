"""The looks a face can wear in the talks, for the studio. A look is how far each muscle goes (MetaHuman's names, 0 to 1; both sides alike unless it ends
in L or R), how the head is held (degrees: turn to his left, nod down, lean to his left), and where the camera stands (degrees round toward his left).
They are held in: these are officers in front of an officer, and a photograph shows the half of what a man means to show."""
import math, os, unreal

import people

FOLDER = "/Game/Looks"
LOOKS = {
    # Hears you out.
    "plain": dict(head=(4, 2, 0), eyes=(0, 0), look=16, face=dict(browLateral=.10, eyeSquintInner=.12, mouthPressU=.08, mouthPressD=.08)),
    # He does not agree, and is too polite to say how much: his chin down, his lower lip out, and he looks from under his brows.
    "stubborn": dict(head=(6, 12, 3), eyes=(-2, -13), look=8, face=dict(browDown=.34, browLateral=.16, eyeSquintInner=.18, mouthLowerLipRollOut=.30, mouthPressU=.20, mouthPressD=.10, jawChinRaiseD=.42, jawChinRaiseU=.16, mouthCornerDepress=.22, jawClench=.25)),
    # Tired, with a number to give: he looks straight at you, and there is no more in it than that.
    "grave": dict(head=(3, 5, 1), eyes=(0, -4), look=6, face=dict(browRaiseIn=.14, browDown=.10, browLateral=.16, eyeSquintInner=.16, mouthPressU=.16, mouthPressD=.16, mouthCornerDepress=.10)),
    # He looks up from his work under one brow.
    "dry": dict(head=(5, 10, -4), eyes=(0, -11), look=9, face=dict(browRaiseOuterL=.44, browRaiseInL=.26, browDownR=.14, eyeSquintInner=.20, mouthPressU=.22, mouthPressD=.22, mouthCornerPullL=.16, mouthDimpleL=.24)),
    # M. de Kergoat (the user: "He should look tired and demoralized"): his lids are heavy and his mouth has gone slack at the corners. He looks a little past you and down, and nothing is held up or held in. And the same man shaved, when he has slept a little and it has not left him.
    "spent": dict(head=(6, 12, -5), eyes=(7, 5), look=8, face=dict(eyeBlink=.32, browRaiseIn=.24, browLateral=.08, eyeSquintInner=.06, mouthCornerDepress=.24, jawOpen=.05, mouthLowerLipDepress=.05)),
    "weary": dict(head=(4, 8, -4), eyes=(2, -3), look=8, face=dict(eyeBlink=.22, browRaiseIn=.24, browLateral=.10, eyeSquintInner=.08, mouthCornerDepress=.18, mouthPressU=.05, mouthPressD=.05)),
    # Hears nothing of what is said to him; he looks at what is under his hands.
    "tends": dict(head=(0, 16, 4), eyes=(0, 16), look=0, face=dict(browDown=.22, browLateral=.14, eyeSquintInner=.22, eyeBlink=.10, mouthPressU=.14, mouthPressD=.14)),
    # Asking, and he would go this minute.
    "eager": dict(head=(2, 1, 2), eyes=(0, -2), look=12, face=dict(browRaiseIn=.34, browRaiseOuter=.40, eyeWiden=.26, eyeCheekRaise=.14, jawOpen=.12, mouthUpperLipRaise=.08, mouthCornerPull=.14, noseNostrilDilate=.2)),
    # The offer comes to him; or a kind word. Glad, and trying not to be seen to be.
    "glad": dict(head=(6, 3, -2), eyes=(0, 0), look=20, face=dict(browRaiseIn=.12, browRaiseOuter=.22, eyeCheekRaise=.42, eyeSquintInner=.18, mouthCornerPull=.34, mouthDimple=.30, mouthPressU=.22, mouthPressD=.22, noseNasolabialDeepen=.20)),
    # Ashamed of being glad, or caught in a doubt: he looks at the table.
    "abashed": dict(head=(10, 9, -3), eyes=(10, 13), look=12, face=dict(browRaiseIn=.34, browLateral=.16, eyeBlink=.02, mouthPressU=.36, mouthPressD=.36, mouthDimple=.16, jawChinRaiseD=.18)),
    # Passed over, or leaned on. It is in the brows, and he has shut his mouth on it.
    "hurt": dict(head=(-3, 5, 2), eyes=(-14, 14), look=22, face=dict(browRaiseIn=.40, browLateral=.34, browDown=.10, eyeSquintInner=.26, mouthPressU=.30, mouthPressD=.30, mouthCornerDepress=.10, jawChinRaiseD=.14, jawClench=.4)),
    # He weighs you.
    "wary": dict(head=(-6, 4, 3), eyes=(5, -3), look=24, face=dict(browDown=.30, browLateral=.24, browRaiseOuterL=.26, eyeSquintInner=.40, mouthPressU=.26, mouthPressD=.26, mouthCornerPullL=.10, jawClench=.35)),
    # Something dry has occurred to him.
    "amused": dict(head=(8, 4, -5), eyes=(-4, -2), look=14, face=dict(browRaiseOuterL=.42, browRaiseInL=.20, browDownR=.10, eyeCheekRaise=.30, eyeSquintInner=.22, mouthCornerPullL=.44, mouthDimpleL=.50, mouthCornerPullR=.14, mouthPressU=.24, mouthPressD=.24, noseNasolabialDeepenL=.3)),
    # Out of the window, at the ships: over his right shoulder, as he sits at the inn.
    "harbour": dict(head=(-44, 1, 0), eyes=(-15, -1), look=-42, face=dict(browRaiseIn=.14, browLateral=.10, eyeSquintInner=.30, eyeLowerLidUp=.20, jawOpen=.012)),
    # He has made up his mind, and says it.
    "resolved": dict(head=(1, -1, 0), eyes=(0, 1), look=18, face=dict(browLateral=.26, browDown=.20, eyeWiden=.06, eyeSquintInner=.16, mouthLipsTightenU=.24, mouthLipsTightenD=.24, jawOpen=.03, jawClench=.2)),
    # The admiral. Bent to his page.
    "bent": dict(head=(-11, 31, 3), eyes=(5, 24), look=0, face=dict(browDown=.34, browLateral=.26, eyeSquintInner=.26, mouthPressU=.24, mouthPressD=.24, mouthCornerDepress=.16)),
    # He looks up, from under his brows, the page still under his hand.
    "up": dict(head=(-3, 17, 0), eyes=(1, -15), look=0, face=dict(browRaiseOuter=.50, browRaiseIn=.28, browLateral=.10, mouthPressU=.18, mouthPressD=.18)),
    # "Good." It is the warmest word he has.
    "dry": dict(head=(-9, 4, -8), eyes=(6, -3), look=0, face=dict(browRaiseOuterR=.62, browRaiseInR=.30, eyeCheekRaise=.42, eyeSquintInner=.24, mouthCornerPullR=.58, mouthCornerPullL=.22, mouthDimpleR=.70, mouthPressU=.20, mouthPressD=.20, noseNasolabialDeepenR=.45)),
    "wry": dict(head=(-7, 3, -5), eyes=(5, -2), look=0, face=dict(browRaiseOuterR=.60, browRaiseInR=.30, browDownL=.12, eyeSquintInner=.14, mouthCornerPullR=.16, mouthDimpleR=.30, mouthPressU=.26, mouthPressD=.26, noseNasolabialDeepenR=.15)),      # as "dry", for a wide mouth, on which that is a grin (T298: young Mr Rennie)
    # "No." He lets the word stand a moment.
    "no": dict(head=(1, 11, 0), eyes=(0, -9), look=0, face=dict(browDown=.80, browLateral=.62, eyeSquintInner=.46, eyeLowerLidUp=.20, mouthPressU=.60, mouthPressD=.60, mouthCornerDepress=.55, jawChinRaiseD=.34, jawClench=.7, noseNasolabialDeepen=.25)),
    # Your letter, at his right hand.
    "reading": dict(head=(-20, 21, -2), eyes=(-9, 17), look=0, face=dict(browRaiseOuter=.20, browLateral=.22, eyeSquintInner=.26, mouthPressU=.16, mouthPressD=.16, mouthLipsTightenU=.16)),
    # The chart, on the other side of him.
    # Half round from the windows, his head round further, to see who has come in.
    "turning": dict(head=(-20, 1, 1), eyes=(-20, 1), look=0, face=dict(browLateral=.16, browRaiseOuter=.14, eyeSquintInner=.16, mouthPressU=.18, mouthPressD=.18)),
    "chart": dict(head=(17, 24, 3), eyes=(8, 18), look=0, face=dict(browLateral=.20, eyeSquintInner=.18, mouthPressU=.10, mouthPressD=.10)),
    # He turns it over, looking past you.
    "weighing": dict(head=(20, 5, 4), eyes=(20, 3), look=0, face=dict(browDown=.24, browLateral=.28, browRaiseOuterL=.34, eyeSquintInner=.44, mouthLipsTightenU=.45, mouthLipsTightenD=.45, mouthPressU=.30, mouthPressD=.30, jawChinRaiseD=.34)),
    # Captain d'Auvergne and the rest of mission 2. Hears you, civil, with all his attention.
    "civil": dict(head=(5, 3, 3), eyes=(0, 0), look=16, face=dict(browRaiseIn=.08, browRaiseOuter=.10, eyeCheekRaise=.08, eyeSquintInner=.10, mouthPressU=.08, mouthPressD=.08, mouthCornerPull=.06)),
    # He weighs how much to say, looking away to the window at his right hand.
    "window": dict(head=(-30, 1, 3), eyes=(-12, 0), look=16, face=dict(browDown=.12, browLateral=.22, browRaiseOuterL=.12, eyeSquintInner=.32, mouthLipsTightenU=.26, mouthLipsTightenD=.26, mouthPressU=.22, mouthPressD=.22, jawChinRaiseD=.16)),
    # It is in the corners of his eyes, and not quite in his mouth.
    "pleased": dict(head=(6, 2, -4), eyes=(0, 0), look=16, face=dict(browRaiseOuter=.14, eyeCheekRaise=.55, eyeSquintInner=.36, eyeLowerLidUp=.14, mouthCornerPull=.20, mouthDimple=.24, mouthPressU=.16, mouthPressD=.16, noseNasolabialDeepen=.14)),
    # His face has shut.
    "cool": dict(head=(2, -3, 0), eyes=(0, 2), look=16, face=dict(browDown=.30, browLateral=.26, eyeSquintInner=.24, eyeLowerLidUp=.10, mouthPressU=.40, mouthPressD=.40, mouthCornerDepress=.22, jawClench=.5, jawChinRaiseD=.14)),
    # Bent over the chart before him.
    "over": dict(head=(6, 27, 2), eyes=(4, 20), look=0, face=dict(browLateral=.18, eyeSquintInner=.18, mouthPressU=.12, mouthPressD=.12)),
    # Tells something against himself, his eyelids low.
    "droll": dict(head=(9, 5, -5), eyes=(0, -2), look=14, face=dict(browRaiseOuter=.34, browRaiseIn=.16, eyeBlink=.16, eyeCheekRaise=.34, eyeSquintInner=.18, mouthCornerPullL=.40, mouthCornerPullR=.24, mouthDimpleL=.36, jawOpen=.03, noseNasolabialDeepen=.16)),
    # Out of breath, and courteous.
    "winded": dict(head=(7, 3, -3), eyes=(0, 0), look=14, face=dict(browRaiseIn=.26, browRaiseOuter=.22, eyeCheekRaise=.16, mouthCornerPull=.16, jawOpen=.10, mouthUpperLipRaise=.05, noseNostrilDilate=.35)),
    # Proud, and a little too quick.
    "proud": dict(head=(-6, -7, 2), eyes=(2, 5), look=-12, face=dict(browLateral=.14, browDown=.14, eyeSquintInner=.16, eyeWiden=.06, mouthPressU=.18, mouthPressD=.18, jawOpen=.02, jawClench=.35, jawChinRaiseD=.12)),
    # He asks for the thing he most wants.
    "asking": dict(head=(3, 0, 1), eyes=(0, 0), look=12, face=dict(browRaiseIn=.38, browLateral=.18, eyeWiden=.10, eyeSquintInner=.12, mouthPressU=.08, mouthPressD=.08, jawOpen=.04, noseNostrilDilate=.12)),
    # Patient, looking a little beside us.
    "patient": dict(head=(-8, 5, -3), eyes=(-10, 3), look=10, face=dict(browRaiseIn=.18, browRaiseOuter=.12, eyeSquintInner=.20, eyeCheekRaise=.12, mouthPressU=.14, mouthPressD=.14, mouthCornerPull=.08)),
    # Half turned to somebody out of the picture.
    "aside": dict(head=(26, 4, 2), eyes=(16, 2), look=-4, face=dict(browRaiseIn=.16, browLateral=.14, eyeSquintInner=.18, mouthPressU=.18, mouthPressD=.18)),
    # Looks back over her shoulder, and down.
    "back": dict(head=(34, 14, 4), eyes=(14, 12), look=0, face=dict(browLateral=.10, browRaiseOuter=.08, eyeSquintInner=.14, mouthPressU=.10, mouthPressD=.10, jawOpen=.01)),
    # Means to have the answer.
    "direct": dict(head=(2, 2, 0), eyes=(0, -1), look=12, face=dict(browDown=.16, browLateral=.12, eyeSquintInner=.18, eyeWiden=.04, mouthPressU=.12, mouthPressD=.12, jawOpen=.02)),
    # His head back and his eyes half shut, taking the value of the place.
    "heavy": dict(head=(-8, -9, 3), eyes=(4, 7), look=-10, face=dict(eyeBlink=.30, eyeSquintInner=.24, eyeCheekRaise=.14, browRaiseOuter=.10, mouthPressU=.16, mouthPressD=.16, mouthCornerPullR=.12, jawChinRaiseD=.10)),
    # Tells us honestly what he does not know.
    "honest": dict(head=(4, 9, 3), eyes=(0, -9), look=10, face=dict(browRaiseIn=.34, browRaiseOuter=.24, eyeCheekRaise=.46, eyeSquintInner=.18, mouthCornerPull=.42, mouthDimple=.24, mouthPressU=.10, mouthPressD=.10, noseNasolabialDeepen=.18, jawOpen=.02)),
    # The master's face when nothing is wrong, and that is most days (the user, 2026-12-29: "jollier").
    "kindly": dict(head=(5, 3, -3), eyes=(0, 0), look=16, face=dict(browRaiseIn=.10, browRaiseOuter=.18, eyeCheekRaise=.46, eyeSquintInner=.20, mouthCornerPull=.42, mouthDimple=.26, mouthPressU=.10, mouthPressD=.10, noseNasolabialDeepen=.25)),
    # Stiff, watching what is being done to his chart.
    "stiff": dict(head=(10, 10, 0), eyes=(8, 14), look=8, face=dict(browDown=.26, browLateral=.20, eyeSquintInner=.22, mouthPressU=.36, mouthPressD=.36, eyeCheekRaise=.20, jawClench=.2)),
    # He has heard it all, and leaves it to us.
    "leaves": dict(head=(4, 2, -3), eyes=(0, 0), look=8, face=dict(browRaiseIn=.32, browLateral=.10, eyeSquintInner=.16, eyeBlink=.06, mouthPressU=.16, mouthPressD=.16, mouthCornerPull=.08, jawChinRaiseD=.08)),
    # Puzzled, loyal, and a little amused.
    "puzzled": dict(head=(7, 2, -4), eyes=(0, 0), look=16, face=dict(browRaiseOuterL=.30, browRaiseInL=.14, browDownR=.14, browLateralR=.12, eyeSquintInner=.18, eyeCheekRaise=.12, mouthCornerPullL=.20, mouthDimpleL=.24, mouthPressU=.16, mouthPressD=.16)),
    # The breakfast before the week. Mr Ashby reckons the days, his eyes on the chart; does not like the cost of it, and looks to the light.
    "counting": dict(head=(3, 15, 0), eyes=(3, 18), look=6, face=dict(browDown=.20, browLateral=.24, eyeSquintInner=.24, mouthPressU=.18, mouthPressD=.18, mouthLipsTightenU=.14)),
    "troubled": dict(head=(-25, 4, -2), eyes=(-13, 2), look=0, face=dict(browRaiseIn=.34, browLateral=.32, browDown=.12, eyeSquintInner=.24, mouthPressU=.24, mouthPressD=.24, mouthCornerDepress=.14)),
    # Mr Penhallow, from under his brows; at his sum, his head bent; pensive and not afraid; and at the sky.
    "stolid": dict(head=(1, 12, 0), eyes=(0, -12), look=6, face=dict(browRaiseOuter=.18, eyeCheekRaise=.32, eyeSquintInner=.20, mouthCornerPull=.24, mouthDimple=.22, mouthPressU=.16, mouthPressD=.16, noseNasolabialDeepen=.18)),
    "sums": dict(head=(8, 27, 2), eyes=(3, 18), look=0, face=dict(browDown=.16, browLateral=.22, eyeSquintInner=.28, eyeCheekRaise=.30, mouthCornerPull=.10, jawOpen=.05, mouthLipsTightenU=.12)),
    "doubtful": dict(head=(5, 7, -8), eyes=(-3, -5), look=6, face=dict(eyeSquintInnerL=.50, eyeCheekRaiseL=.32, eyeBlinkL=.16, browDownL=.30, browRaiseOuterR=.32, eyeSquintInnerR=.16, eyeCheekRaiseR=.24, mouthCornerPullL=.22, mouthDimpleL=.24, mouthCornerDepressR=.16, mouthPressU=.20, mouthPressD=.20)),
    "weather": dict(head=(-46, -5, 0), eyes=(-10, -4), look=0, face=dict(browDown=.20, browLateral=.18, eyeSquintInner=.42, eyeCheekRaise=.40, mouthPressU=.24, mouthPressD=.24, mouthCornerPull=.14)),
    # Renouf, placid; seeing a harbour in the beams overhead; and his small eyes gone in a smile.
    "placid": dict(head=(3, 3, 1), eyes=(0, 0), look=6, face=dict(eyeBlink=.24, eyeSquintInner=.16, eyeCheekRaise=.10, mouthPressU=.12, mouthPressD=.12)),
    "roof": dict(head=(20, -15, 3), eyes=(8, -14), look=0, face=dict(browRaiseIn=.20, browRaiseOuter=.24, eyeSquintInner=.12, mouthPressU=.08, mouthPressD=.08)),
    "slits": dict(head=(5, 1, -5), eyes=(0, 0), look=6, face=dict(eyeCheekRaise=.70, eyeSquintInner=.46, eyeBlink=.24, mouthCornerPullL=.52, mouthCornerPullR=.22, mouthDimpleL=.46, mouthPressU=.16, mouthPressD=.16, noseNasolabialDeepen=.22)),
    # The supper, where nobody looks at us (T286). The count in the middle of a story, to Mr Ashby at his left; Mr Ashby, who likes it; Mademoiselle Corlay, who says to the nephew across the table how a thing is done; the
    # nephew, who has an answer; and the abbe, who listens to her over his bowl.
    "tells": dict(head=(40, 2, -4), eyes=(16, 0), look=14, face=dict(browRaiseOuter=.36, browRaiseIn=.22, eyeCheekRaise=.40, eyeSquintInner=.18, mouthCornerPullL=.42, mouthCornerPullR=.32, mouthDimpleL=.26, jawOpen=.15, mouthUpperLipRaise=.08, mouthLowerLipDepress=.16, noseNasolabialDeepen=.20)),
    "hears": dict(head=(-38, 5, 5), eyes=(-14, 1), look=16, face=dict(browRaiseIn=.12, browRaiseOuter=.20, eyeCheekRaise=.40, eyeSquintInner=.18, mouthCornerPull=.32, mouthDimple=.26, mouthPressU=.14, mouthPressD=.14, noseNasolabialDeepen=.16)),
    "puts": dict(head=(-12, 2, -3), eyes=(11, 0), look=12, face=dict(browDown=.12, browLateral=.10, browRaiseOuter=.14, eyeSquintInner=.18, jawOpen=.13, mouthLowerLipDepress=.18, mouthUpperLipRaise=.05)),
    "heeds": dict(head=(-14, -4, 2), eyes=(-6, 1), look=-12, face=dict(browDown=.26, browLateral=.18, eyeSquintInner=.20, mouthPressU=.10, mouthPressD=.10, jawOpen=.03, jawClench=.2)),
    "watches": dict(head=(-32, 8, 4), eyes=(-14, 2), look=10, face=dict(browRaiseIn=.24, browRaiseOuter=.14, eyeSquintInner=.16, eyeCheekRaise=.12, mouthPressU=.12, mouthPressD=.12, mouthCornerPull=.10)),
    # The small man in black at the gangway, his face nearly in profile: what is he looking at? Worry about his eyes, his lips tight.
    "sidelong": dict(head=(46, 2, 3), eyes=(18, 3), look=-4, face=dict(browRaiseIn=.34, browLateral=.34, browDown=.16, eyeSquintInner=.36, eyeLowerLidUp=.18, mouthLipsPurseU=.22, mouthLipsPurseD=.22, mouthLipsTightenU=.40, mouthLipsTightenD=.40, mouthPressU=.36, mouthPressD=.36, mouthCornerDepress=.12, jawChinRaiseD=.22)),
    # Mr Penhallow with his hand on the chart, to the pilot across the table: concerned, with the squint of a man who is by nature sunny.
    "concerned": dict(head=(-17, -3, 2), eyes=(-6, -1), look=10, face=dict(browDown=.22, browLateral=.26, browRaiseIn=.18, eyeSquintInner=.38, eyeCheekRaise=.30, eyeLowerLidUp=.12, mouthPressU=.24, mouthPressD=.24, mouthCornerPull=.10, jawChinRaiseD=.10)),
    # He bends over the pilot's shoulder to see what is being done to his chart. His back does the bending, and his neck gives a little of it back.
    "distrusts": dict(head=(14, -2, -4), eyes=(8, 22), look=8, face=dict(browDown=.34, browLateral=.24, eyeSquintInner=.36, eyeCheekRaise=.18, mouthPressU=.32, mouthPressD=.32, mouthLipsTightenU=.18, jawClench=.2, jawChinRaiseD=.14)),
    # On the quarterdeck in the morning: he asks us, straight out, for the thing he most wants; and his uncle, coming after, has his eyes on him.
    "asks": dict(head=(1, -3, -3), eyes=(0, 0), look=6, face=dict(browRaiseIn=.40, browRaiseOuter=.20, browLateral=.10, eyeWiden=.10, jawOpen=.13, mouthLowerLipDepress=.16, mouthUpperLipRaise=.06)),
    "follows": dict(head=(-9, 5, 3), eyes=(-5, 1), look=4, face=dict(browRaiseIn=.32, browRaiseOuter=.10, eyeSquintInner=.12, eyeCheekRaise=.12, mouthPressU=.14, mouthPressD=.14, mouthCornerPull=.08)),
    # The young man bent behind a gun, looking along it at us: his back bends, and his neck gives most of it back.
    # On one knee behind it (T286): his right eye along the top of the barrel, and the left one, which is off the line, shut.
    "sights": dict(head=(0, -34, -4), eyes=(0, -10), look=0, face=dict(eyeBlinkL=.92, eyeSquintInnerL=.40, eyeCheekRaiseL=.34, browDownL=.22, eyeSquintInnerR=.12, browRaiseOuterR=.12, mouthPressU=.16, mouthPressD=.16, mouthCornerPullL=.10)),
    # She watches the cup and not the man, and her own lips part a little, as they do on anybody who feeds another (`sister-cup`). And asleep where she sat down (`sister-asleep`): everything in her face has let go, and she is not pretty in it.
    "gives": dict(head=(4, 15, 4), eyes=(3, 15), look=0, face=dict(browRaiseIn=.14, browLateral=.10, eyeSquintInner=.16, jawOpen=.05, mouthLowerLipDepress=.05)),
    "asleep": dict(head=(13, 17, 10), eyes=(0, 6), look=0, face=dict(eyeBlink=1.0, browRaiseIn=.04, jawOpen=.10, mouthCornerDepress=.10, mouthLowerLipDepress=.06)),
    # The four fetched (`fetched-four`). The nephew, chewing, looks up sideways at the abbe to see whether he will take it; the abbe looks at the half biscuit and has not understood yet; the count asleep with his head gone back, and something in the
    # dream that pleases him; and she on his shoulder, her chin up.
    "shares": dict(head=(32, -9, 4), eyes=(12, -5), look=0, face=dict(browRaiseIn=.20, browRaiseOuter=.24, eyeCheekRaise=.20, mouthCornerPullR=.20, mouthCornerPullL=.10, mouthPressU=.14, mouthPressD=.14, jawClench=.4, eyeSquintInner=.10)),
    "lost": dict(head=(-22, 13, 4), eyes=(-11, 10), look=0, face=dict(browRaiseIn=.36, browLateral=.16, browRaiseOuter=.08, jawOpen=.05, mouthLowerLipDepress=.05)),
    "dreams": dict(head=(-9, -2, 7), eyes=(0, 3), look=0, face=dict(eyeBlink=1.0, browRaiseOuter=.10, eyeCheekRaise=.14, mouthCornerPull=.26, mouthDimple=.10, jawOpen=.03)),
    "sleeps": dict(head=(-8, -7, -15), eyes=(0, 4), look=0, face=dict(eyeBlink=1.0, browRaiseIn=.06, jawOpen=.12, mouthLowerLipDepress=.05, mouthUpperLipRaise=.03)),
    # Captain d'Auvergne on his stair, who speaks low: no smile, and he has seldom looked at anybody so kindly.
    "kind": dict(head=(-14, 6, -7), eyes=(-3, 1), look=0, face=dict(browRaiseIn=.30, browLateral=.04, browRaiseOuter=.14, eyeCheekRaise=.34, eyeSquintInner=.10, mouthCornerPull=.12, jawOpen=.13, mouthUpperLipRaise=.05, mouthLowerLipDepress=.14)),
    # The road home with the news (docs/design/level-3-the-news.md). The boy with the slate looks up at the lieutenant to see whether he is believed; who counts the strokes. Captain d'Auvergne finds that he had not believed it; the admiral
    # reads on while he rings; and Lord Spencer goes back to a line of your letter.
    "believed": dict(head=(22, -8, -5), eyes=(24, -11), look=0, face=dict(browRaiseIn=.36, browRaiseOuter=.30, eyeWiden=.10, eyeCheekRaise=.12, jawOpen=.11, mouthUpperLipRaise=.07, mouthCornerPull=.08, noseNostrilDilate=.35)),
    "counts": dict(head=(-15, 27, -3), eyes=(-7, 20), look=0, face=dict(browRaiseIn=.10, browRaiseOuterR=.16, browLateral=.20, eyeSquintInner=.24, mouthPressU=.10, mouthPressD=.10, jawOpen=.02)),
    "struck": dict(head=(-3, 21, 4), eyes=(-1, 19), look=0, face=dict(browRaiseIn=.38, browLateral=.18, eyeSquintInner=.10, jawOpen=.09, mouthLowerLipDepress=.08, mouthCornerDepress=.10)),
    "rings": dict(head=(-6, 20, 1), eyes=(-3, 17), look=0, face=dict(browDown=.38, browLateral=.26, eyeSquintInner=.30, mouthLipsTightenU=.24, mouthPressU=.24, mouthPressD=.24, jawClench=.3)),
    "rereads": dict(head=(15, 22, -4), eyes=(9, 18), look=0, face=dict(browRaiseIn=.22, browRaiseOuterL=.14, browLateral=.16, eyeSquintInner=.18, eyeBlink=.06, mouthPressU=.14, mouthPressD=.14)),
    "aims": dict(head=(0, -34, 2), eyes=(0, -10), look=0, face=dict(browDown=.24, browLateral=.10, eyeSquintInner=.30, eyeCheekRaise=.10, mouthPressU=.16, mouthPressD=.16, jawClench=.25)),
    # And at breakfast, where nothing is wrong at all: he looks right at us.
    "guileless": dict(head=(2, -2, -3), eyes=(0, 0), look=6, face=dict(browRaiseIn=.34, browRaiseOuter=.42, eyeWiden=.12, eyeCheekRaise=.40, eyeSquintInner=.04, mouthCornerPull=.74, mouthDimple=.34, jawOpen=.09, mouthUpperLipRaise=.16, noseNasolabialDeepen=.30)),
}
ALONE = ("jawOpen", "jawLeft", "jawRight", "jawFwd", "mouthLeft", "mouthRight")


def curves(look):
    out = {}
    for k, v in look["face"].items():
        for n in ([k] if k in ALONE or k[-1] in "LR" else [k + "L", k + "R"]): out[n] = max(out.get(n, 0), v)
    side, down = look["eyes"]                                       # degrees; a whole look aside is about 40
    for e in "LR":
        out[("eyeLookLeft" if side > 0 else "eyeLookRight") + e] = abs(side) / 40
        out[("eyeLookDown" if down > 0 else "eyeLookUp") + e] = abs(down) / 40
        if down > 0: out["eyeBlink" + e] = out.get("eyeBlink" + e, 0) + down / 40 * 0.45      # the lid goes down with the eye
    return out


def sequence(path, mesh):
    """An empty animation of a second, for this mesh's own skeleton."""
    if unreal.EditorAssetLibrary.does_asset_exist(path): unreal.EditorAssetLibrary.delete_asset(path)
    f = unreal.AnimSequenceFactory()
    f.set_editor_property("target_skeleton", mesh.get_skeletal_mesh_asset().get_editor_property("skeleton"))
    seq = unreal.AssetToolsHelpers.get_asset_tools().create_asset(path.split("/")[-1], FOLDER, unreal.AnimSequence, f)
    if os.environ.get("MAN") in SHORT: seq.set_editor_property("retarget_source_asset", mesh.get_skeletal_mesh_asset())      # it is made on his own bones, and is not to be stretched to them again
    c = seq.get_editor_property("controller")
    c.set_frame_rate(unreal.FrameRate(30, 1)); c.set_number_of_frames(unreal.FrameNumber(30))
    return seq, c


def muscles(name, face, film=False):
    seq, c = sequence(f"{FOLDER}/L_{name}", face)
    if film: hold(name, face, c)      # the figure built for film takes no neck from its body
    for k, v in curves(LOOKS[name]).items():
        n = "CTRL_expressions_" + k
        unreal.AnimationLibrary.add_curve(seq, n, unreal.RawCurveTrackTypes.RCT_FLOAT, False)
        unreal.AnimationLibrary.add_float_curve_key(seq, n, 0, v); unreal.AnimationLibrary.add_float_curve_key(seq, n, 1, v)
    unreal.EditorAssetLibrary.save_loaded_asset(seq)
    return seq


def neck(name, body):
    """How the head is held. The face takes its neck from the body's, whatever is played on the face itself, so this is the body's to play, hidden or not."""
    seq, c = sequence(f"{FOLDER}/N_{name}", body)
    hold(name, body, c)
    unreal.EditorAssetLibrary.save_loaded_asset(seq)
    return seq


def hold(name, body, c):
    turn, nod, lean = LOOKS[name]["head"]
    for bone, share in (("neck_01", 0.2), ("neck_02", 0.3), ("head", 0.5)):
        t, whole = REST.setdefault(bone, (body.get_socket_transform(bone, unreal.RelativeTransformSpace.RTS_PARENT_BONE_SPACE), body.get_socket_transform(bone, unreal.RelativeTransformSpace.RTS_COMPONENT)))
        q = t.rotation
        # Turned about the figure's own axes (z up, y before him), carried into the joint's.
        for axis, a in ((unreal.Vector(0, 0, 1), -turn), (unreal.Vector(1, 0, 0), -nod), (unreal.Vector(0, 1, 0), lean)):
            if a: q = q * unreal.MathLibrary.rotator_from_axis_and_angle(whole.rotation.unrotate_vector(axis), a * share).quaternion()
        c.add_bone_curve(bone); c.set_bone_track_keys(bone, [t.translation] * 31, [q] * 31, [t.scale3d] * 31)
    # A joint that is not told where to be goes to where Epic's own skeleton has it. On a man whose height was changed (body_cm in people.py) those are not his shoulders, and their skin came through his coat.
    if os.environ.get("MAN") in SHORT:
        for bone in [str(body.get_bone_name(i)) for i in range(body.get_num_bones())]:
            if bone.startswith("FACIAL") or bone in ("neck_01", "neck_02", "head", "root", "None"): continue
            t = REST.setdefault(bone, (body.get_socket_transform(bone, unreal.RelativeTransformSpace.RTS_PARENT_BONE_SPACE), None))[0]
            c.add_bone_curve(bone); c.set_bone_track_keys(bone, [t.translation] * 31, [t.rotation] * 31, [t.scale3d] * 31)


SHORT = {k for k, v in people.PEOPLE.items() if v.get("body_cm")}
REST = {}
MADE = {}


def wear(name, actor, film=False):
    """Puts the look on his face; gives back where the camera should stand."""
    # Setting a property on a figure made from a blueprint makes Unreal build him again, and what was in hand is then a part of nobody: so his parts are asked for anew after it.
    parts = lambda: [f for f in actor.get_components_by_class(unreal.SkeletalMeshComponent) if f.get_name() in ("Face", "Body")]
    for i in range(len(parts())): parts()[i].set_editor_property("visibility_based_anim_tick_option", unreal.VisibilityBasedAnimTickOption.ALWAYS_TICK_POSE_AND_REFRESH_BONES)
    for f in parts():
        # Made once in a sitting: to make again the look he has on is to delete it from under him, and he is then a part of nobody again.
        key = (name, f.get_name(), film)
        if key not in MADE: MADE[key] = muscles(name, f, film) if f.get_name() == "Face" else neck(name, f)
        seq = MADE[key]
        f.set_update_animation_in_editor(True)
        if film:
            # A blueprint's own part does not heed play_animation, and says that it is playing. And it takes up a second look only if it has been put out of the first one's mode.
            f.set_animation_mode(unreal.AnimationMode.ANIMATION_BLUEPRINT); f.override_animation_data(seq, True, True, 0.2, 1.0); continue
        f.set_animation_mode(unreal.AnimationMode.ANIMATION_SINGLE_NODE)
        f.play_animation(seq, True)
    unreal.log("AYP look %s: %d muscles" % (name, len(curves(LOOKS[name]))))
    return LOOKS[name]["look"]


def missed(name, actor):
    """The muscle that is furthest from where this look puts it, and by how much: nought when he wears it."""
    i = next(f for f in actor.get_components_by_class(unreal.SkeletalMeshComponent) if f.get_name() == "Face").get_anim_instance()
    return max((abs(i.get_curve_value("CTRL_expressions_" + k) - v), k) for k, v in curves(LOOKS[name]).items())


def held(actor):
    """How far his head is turned from how it was first found, in degrees, to see that he has done as he was told."""
    f = next(f for f in actor.get_components_by_class(unreal.SkeletalMeshComponent) if f.get_name() == "Face")
    now = f.get_socket_transform("head", unreal.RelativeTransformSpace.RTS_COMPONENT).rotation
    return math.degrees(now.angular_distance(REST["head"][1].rotation))
