"""Small mends to paintings that cost nothing: a part of one try laid into another, where the paint did what was asked and touched something else as well.   T286
  ~/.local/opt/blender-4.5.9/4.5/python/bin/python3.11 mend.py <the main checkout's tools/scene/raw/jersey/painted> <which>
Which: castle-room (.b's face in .c), deck-morning (both men as they were, over .b's guns without the hoops), deck-evening (the flag of .c as it was before 1801),
breakfast-chart (.b's hand with .c's thumb, moved so that the finger's end is on the pool; writes the hand's mask too, for OVER= of chart-back.py),
council-sails and council-sails-flag (the ensign's union as it was before 1801), renouf-remembering (no earring in his right ear, nor one hanging in the air at his jaw), deck-count (his nephew's hair, at the edge, black and not brown). Each writes a new name and paints over nothing."""
import importlib.util, os, sys
import numpy as np
import OpenImageIO as oiio

spec = importlib.util.spec_from_file_location("fit", os.path.dirname(os.path.abspath(__file__)) + "/chart-fit.py"); fit = importlib.util.module_from_spec(spec); spec.loader.exec_module(fit)
D, WHICH = sys.argv[1] + "/", sys.argv[2]; read = lambda n: fit.read(D + n + ".png"); H, W = 2160, 3840; Y, X = np.mgrid[0:H, 0:W].astype(float)
soft = lambda m, r: fit.box(fit.box(m.astype(float), r), r)[..., None]


def write(n, p):
    assert not os.path.exists(D + n + ".png"), n + " is there already"
    b = oiio.ImageBuf(oiio.ImageSpec(p.shape[1], p.shape[0], p.shape[2], oiio.UINT8)); b.set_pixels(oiio.ROI(), np.ascontiguousarray(np.clip(p, 0, 1), np.float32)); b.write(D + n + ".png"); print(n)


def inside(c):
    m = np.zeros((H, W), bool)
    for (x0, y0), (x1, y1) in zip(c, c[1:] + c[:1]):
        if y0 != y1: m ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
    return m


def lay(under, over, m): return under * (1 - m) + over * m


if WHICH == "castle-room": write("castle-room.c.face", lay(read("castle-room.c"), read("castle-room.b"), soft(((X - 2062) / 62) ** 2 + ((Y - 768) / 88) ** 2 < 1, 10)))
if WHICH == "deck-morning": write("deck-morning.b.faces", lay(read("deck-morning"), read("deck-morning.b"), soft(Y > 1095, 14)))
if WHICH == "deck-evening":      # the paint gave the flag the red saltire of 1801: the red within the diagonals becomes their own white, and the upright cross and the blue stay
    p = read("deck-evening.c"); x0, y0, x1, y1 = 1793, 709, 1880, 760; q = p[y0:y1, x0:x1]; x, y = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]; r, g, b = q[..., 0], q[..., 1], q[..., 2]
    upright = ((x >= 1840) & (x <= 1851)) | ((y >= 730) & (y <= 740)); near = (y > 713) & (y < 754) & (x > 1802); step = lambda v, a, w: np.clip((v - a) / w, 0, 1)
    red = (np.maximum(step(r - g, .165, .05), step(r - b, .03, .04) * step(r, .34, .06) * step(-r, -.74, .05) * near) * ~upright)[..., None]; p[y0:y1, x0:x1] = lay(q, np.array([.80, .68, .54]), red); write("deck-evening.c.flag", p)
if WHICH == "breakfast-chart":
    THUMB = [(2210, 1674), (2404, 1669), (2478, 1665), (2542, 1676), (2642, 1685), (2738, 1700), (2794, 1740), (2834, 1732), (2874, 1764), (2930, 1780), (2930, 1840), (2170, 1840)]
    HAND = [(98, 330), (101, 312), (116, 303), (150, 294), (215, 288), (290, 268), (355, 262), (352, 245), (362, 221), (390, 203), (420, 176), (455, 157), (500, 143), (540, 128), (575, 122), (620, 132), (680, 156), (739, 194), (785, 201), (806, 191), (830, 179), (909, 179), (974, 181), (1039, 173), (1170, 169),
            (1300, 151), (1740, 90), (1740, 562), (1300, 549), (1170, 532), (1052, 510), (1000, 500), (909, 481), (837, 477), (799, 472), (769, 449), (754, 431), (678, 442), (627, 459), (541, 465), (425, 459), (354, 449), (330, 425), (321, 404), (327, 384), (316, 379), (320, 367), (273, 366), (197, 369), (146, 368), (116, 358), (101, 340)]
    p = lay(read("breakfast-chart.b"), read("breakfast-chart.c"), soft(inside(THUMB), 7)); hand = inside([(2100 + a, 1300 + b) for a, b in HAND]).astype(float)
    # The finger's end was at 2198, 1628, and the pool is at 2242, 1611 (chart-fit.py): the hand and the paper close about it move by this much, and the sleeve less and less.
    dx, dy = 37, -17; m = hand
    for axis in (0, 1):
        for _ in range(45): e = np.pad(m, [(1, 1) if i == axis else (0, 0) for i in (0, 1)]); n = m.shape[axis]; m = np.maximum(m, np.maximum(np.take(e, range(n), axis), np.take(e, range(2, n + 2), axis)))
    t = np.clip((3050 - X) / 430, 0, 1); w = np.clip(fit.box(fit.box(m, 30), 20), 0, 1) * t * t * (3 - 2 * t); x, y = X - dx * w, Y - dy * w; moved = fit.between(hand, x, y)
    write("breakfast-chart.c.hand", fit.between(p, x, y)); write("breakfast-chart.c.mask", np.repeat(moved[..., None], 3, 2)); on = np.where(moved > .5); end = on[1].min(); print("the finger's end: %d, %d" % (end, on[0][on[1] < end + 4].mean()))


def corners(c, w, h):
    y, x = np.mgrid[0:h, 0:w].astype(float); m = np.zeros((h, w), bool)
    for (x0, y0), (x1, y1) in zip(c, c[1:] + c[:1]):
        if y0 != y1: m ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return m


if WHICH == "council-sails":      # the red within each of the four diagonal arms becomes the white that lies beside it
    p = read("council-sails.c"); x0, y0, w, h = 850, 640, 180, 150; q = p[y0:y0 + h, x0:x0 + w].copy()
    for arm in ([(5, 11), (16, 15), (61, 53), (54, 55), (34, 45), (5, 22)], [(19, 103), (68, 80), (77, 83.5), (33, 106), (21, 105)], [(101, 70), (111, 63), (149, 57), (157, 62), (133, 66), (113, 71)], [(117, 94), (134, 97), (168, 131), (168, 137), (161, 135)]):
        near = corners(arm, w, h); red = np.clip((1 - q[..., 1] / np.maximum(q[..., 0], .05) - .20) / .08, 0, 1); white = np.clip(fit.box(near.astype(float), 3) * 9, 0, 1) * (red < .05) * (q.mean(-1) > .42); pale = (q * white[..., None]).sum((0, 1)) / white.sum()
        q = lay(q, pale * (.9 + .35 * (q.mean(-1) - q.mean(-1)[near].mean()))[..., None], (red * np.clip(fit.box(near.astype(float), 1) * 2.5, 0, 1))[..., None])
    p[y0:y0 + h, x0:x0 + w] = q; write("council-sails.c.flag", p)
if WHICH == "renouf-remembering":
    p = read("breakfast-renouf-remembering.b"); h, w = p.shape[:2]
    for shape, dx, dy in (([(832.5, 627), (843, 628), (843, 663), (822, 664), (824, 660), (828, 653), (831, 644), (832.5, 635)], 17, 0), ([(466, 577), (475, 577), (475, 595), (466, 595)], 9, -4), ([(465, 594), (485, 594), (485, 616), (465, 616)], 1, 22)):      # each is covered by what lies so far to the side of it
        m = fit.box(corners(shape, w, h).astype(float), 1)[..., None]; p = lay(p, np.roll(p, (-dy, -dx), (0, 1)), m)
    write("breakfast-renouf-remembering.b.ring", p)
if WHICH == "deck-count":
    p = read("deck-count"); h, w = p.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(float); l = fit.box(p, 2).mean(-1); hair = np.clip((.56 - l) / .16, 0, 1) * np.clip((185 - x) / 30, 0, 1) * np.clip((345 - y) / 25, 0, 1)
    write("deck-count.hair", lay(p, (p.mean(-1) ** 1.35)[..., None] * np.array([.50, .47, .47]), hair[..., None]))
if WHICH == "council-sails-flag":      # .d put a little of the red back: the whole ensign of .c.flag is laid in it
    write("council-sails.d.flag", lay(read("council-sails.d"), read("council-sails.c.flag"), soft(inside([(852, 646), (1010, 694), (1132, 730), (1150, 848), (1060, 832), (868, 824)]), 3)))
if WHICH == "beach-last":      # a square of it for the night glass (T298); the lamp's path on the water is dimmed first, for so long a light throws a green pillar into the trees through the glass
    p = read("beach-last.b"); on = np.clip((Y - 1310) / 190, 0, 1) * np.exp(-((X - 1733) / 190) ** 4); p = p * ((1 - .72 * on) ** (1 / 2.2))[..., None]; write("beach-last.b.square", p[:, 590:2750])
if WHICH == "wounded-sand":     # the lantern went forward with the man, and its long mark on the water had stayed behind him: the two strips of water change places (T298)
    p = read("wounded-sand.c"); d = 372; q = p.copy()
    for at, by in ((1190, -d), (1190 - d, d)):
        m = np.clip((232 - np.abs(X - at)) / 130, 0, 1) * np.clip((Y - 1392) / 46, 0, 1); m = (m * m * (3 - 2 * m))[..., None]; q = q * (1 - m) + np.roll(p, -by, 1) * m
    m = np.exp(-(((X - 1066) / 22) ** 4 + ((Y - 1080) / 15) ** 4))[..., None]; q = q * (1 - m) + np.roll(q, 34, 0) * m      # and the stump of a stick that had stayed in his other hand
    write("wounded-sand.c.mark", q)
if WHICH == "gorey-weighing":   # the bars go into the capstan's side: the four square holes that the paint had put in the top of it as well are filled with the planks beside them (T298)
    q = read("gorey-weighing.c")
    for x, y, rx, ry, dx, dy in ((1792, 1502, 44, 18, 112, -5), (2166, 1500, 34, 17, -100, 5), (1654, 1642, 30, 24, 92, -5), (2297, 1637, 29, 33, -88, 5)):
        m = np.exp(-(((X - x) / rx) ** 6 + ((Y - y) / ry) ** 6))[..., None]; q = q * (1 - m) + np.roll(q, (-dy, -dx), (0, 1)) * m
    write("gorey-weighing.c.head", q)
