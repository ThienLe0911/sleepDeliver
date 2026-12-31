"""Lam theo bộ hình của người chơi (F40): khớp của từng tư thế và chuyển động của từng clip."""
from math import cos, pi, sin

import numpy as np
from art_puppet import blend, ease, move, ramp, scale, turn

TAU = 2 * pi
# tên xương: (khớp đầu, khớp cuối, bán kính, lớp)
BONES = [("tt", "tm", 9, 0), ("tm", "tb", 8, 0), ("hp", "ch", 11, 0.4), ("ch", "nk", 6, 0.6),
         ("hd", "no", 17, 1), ("hd", "el", 7, 1), ("hd", "er", 7, 0.8),
         ("ch", "f1", 4, 0.8), ("f1", "f2", 3, 0.8), ("ch", "g1", 3, -0.8), ("g1", "g2", 2.5, -0.8),
         ("hp", "b1", 6, 0.6), ("b1", "b2", 3, 0.6), ("hp", "c1", 3, -1), ("c1", "c2", 2.5, -1),
         ("nk", "sc", 3, 0.7), ("nk", "sd", 3, 0.5), ("sh", "sw", 5, 1.2)]
SLEEP_BONES = [("hp", "ch", 20, 0), ("tb", "tt", 9, 0.4), ("hd", "no", 12, 1), ("hd", "el", 5, 1), ("hd", "er", 5, 1)]
MIST_BONES = [("tt", "hp", 14, 0), ("hp", "nk", 14, 0), ("nk", "no", 16, 1)]


def J(text):
    out = {}
    for item in text.split():
        k, v = item.split("=")
        out[k] = tuple(float(n) for n in v.split(","))
    return out


# (gốc chân, khớp) theo tọa độ bảng nguồn
JOINTS = {
    "lam_reach": ((140, 466), J("tt=57,420 tm=80,413 tb=110,424 hp=113,437 ch=142,437 nk=148,430 hd=163,420 no=181,431 el=139,395 er=159,393 f1=146,451 f2=164,468 g1=160,450 g2=174,460 b1=95,445 b2=81,457 c1=105,451 c2=90,461")),
    "lam_tuck": ((271, 467), J("tt=193,415 tm=214,428 tb=243,424 hp=248,437 ch=277,440 nk=281,430 hd=296,420 no=315,430 el=272,395 er=291,392 f1=272,452 f2=266,467 g1=284,455 g2=275,463 b1=247,455 b2=263,467 c1=257,452 c2=259,465")),
    "lam_stretch": ((403, 466), J("tt=331,398 tm=343,420 tb=372,424 hp=375,437 ch=406,438 nk=410,430 hd=425,420 no=443,431 el=402,395 er=421,393 f1=412,451 f2=430,465 g1=424,449 g2=441,457 b1=356,444 b2=340,456 c1=367,451 c2=352,460")),
    "lam_rise": ((130, 634), J("tt=60,577 tm=80,595 tb=103,605 hp=110,610 ch=136,600 nk=133,590 hd=148,577 no=167,583 el=122,549 er=145,544 f1=140,605 f2=147,619 g1=152,605 g2=157,614 b1=102,621 b2=93,636 c1=121,619 c2=111,629 sc=98,590")),
    "lam_apex": ((512, 611), J("tt=437,547 tm=455,560 tb=481,572 hp=487,580 ch=512,575 nk=516,566 hd=531,557 no=549,560 el=502,531 er=525,524 f1=526,585 f2=537,596 g1=534,582 g2=546,590 b1=471,590 b2=460,604 c1=485,593 c2=471,605 sc=483,552")),
    "lam_drop": ((622, 627), J("tt=568,551 tm=575,580 tb=597,594 hp=605,600 ch=628,597 nk=626,590 hd=643,580 no=660,590 el=621,548 er=645,548 f1=622,608 f2=617,618 g1=636,608 g2=630,618 b1=606,612 b2=628,623 c1=612,616 c2=619,626 sc=597,553")),
    "lam_crouch": ((733, 635), J("tt=681,554 tm=689,580 tb=707,594 hp=714,605 ch=738,606 nk=742,598 hd=757,586 no=777,599 el=738,559 er=761,558 f1=738,618 f2=735,633 g1=748,618 g2=741,628 b1=713,620 b2=731,633 c1=722,618 c2=727,630")),
    "lam_sit": ((128, 329), J("tt=73,262 tm=85,290 tb=103,317 hp=116,314 ch=132,298 nk=133,284 hd=136,264 no=149,275 el=113,234 er=150,231 f1=134,312 f2=135,328 g1=143,312 g2=143,327 b1=115,321 b2=126,327 c1=111,320 c2=118,326")),
    "lam_ready": ((124, 800), J("tt=64,731 tm=72,762 tb=103,775 hp=112,778 ch=125,762 nk=131,752 hd=135,735 no=147,746 el=114,700 er=151,700 f1=137,770 f2=148,772 g1=144,764 g2=150,768 sh=150,770 sw=189,734 b1=106,788 b2=97,800 c1=136,785 c2=140,798 sc=97,739 sd=92,757")),
    "lam_cut": ((538, 801), J("tt=480,736 tm=489,763 tb=518,775 hp=526,777 ch=540,762 nk=545,752 hd=549,736 no=561,747 el=524,703 er=563,703 f1=549,768 f2=560,778 g1=553,765 g2=560,777 sh=560,778 sw=600,796 b1=520,788 b2=511,800 c1=551,785 c2=570,798 sc=509,738 sd=511,758")),
    "lam_sweep": ((770, 801), J("tt=706,745 tm=718,765 tb=752,776 hp=763,778 ch=772,765 nk=779,753 hd=780,738 no=792,747 el=753,703 er=792,701 f1=795,758 f2=808,754 g1=793,759 g2=806,755 sh=806,760 sw=836,745 b1=757,789 b2=746,800 c1=783,787 c2=790,799 sc=739,742 sd=742,764")),
    "lam_bare": ((905, 800), J("tt=848,731 tm=856,758 tb=884,768 hp=897,778 ch=904,761 nk=912,753 hd=912,735 no=924,745 el=887,700 er=926,699 f1=931,756 f2=949,750 g1=929,757 g2=947,751 sh=947,753 sw=964,741 b1=884,788 b2=877,798 c1=916,781 c2=921,795 sd=876,763")),
    "lam_sleep": ((122, 1077), J("hp=100,1050 ch=126,1048 tb=92,1070 tt=136,1072 hd=152,1048 no=152,1064 el=139,1013 er=184,1034")),
    "lam_mist": ((146, 944), J("tt=68,905 hp=115,915 nk=150,905 no=187,903")),
    "lam_ghost": ((286, 944), J("tt=212,903 hp=255,915 nk=290,905 no=327,903")),
    "lam_flow": ((436, 944), J("tt=345,905 hp=400,915 nk=440,905 no=477,903")),
}
FEET = "f2 g2 b2 c2"
HEAD = "hd no el er"
LEGS = "f1 f2 g1 g2 b1 b2 c1 c2"


def bones_of(name):
    return SLEEP_BONES if name == "lam_sleep" else MIST_BONES if name in ("lam_mist", "lam_ghost", "lam_flow") else BONES


class Fox:
    """Chọn hình nguồn và khớp đích cho từng clip; `u` chạy 0..1 trong clip."""

    def __init__(self, joints):
        self.p = {k[4:]: v for k, v in joints.items()}

    def tail(self, j, root, tip):
        j = turn(j, "tm tt", "tb", root)
        return turn(j, "tt", "tm", tip)

    def head(self, j, deg, dx=0.0, dy=0.0):
        return move(turn(j, HEAD, "nk", deg), HEAD, dx, dy)

    def ears(self, j, deg, both=True):
        return turn(j, "el er" if both else "el", "hd", deg)

    def between(self, a, b, t, change=0.5, soft=0.16, limbs=0.3):
        """Đi từ tư thế a sang b: khớp trôi dần, hình đổi quanh mốc `change`."""
        A, B = self.p[a], self.p[b]
        t = ease(t)
        k = ramp(t, change - soft, change + soft)
        mid = blend(A, B, t)

        def fill(own):
            """Chân chỉ theo một phần, vì hai hình có chân chồng nhau khác nhau; khớp riêng thì giữ nguyên."""
            out = {**own, **mid}
            hip = mid["hp"] - own["hp"]
            chest = mid["ch"] - own["ch"]
            for n in LEGS.split():
                near = own[n] + (chest if n[0] in "fg" else hip)
                out[n] = near + (mid[n] - near) * limbs
            return out

        return [(a, 1 - k, fill(A)), (b, k, fill(B))]

    def each(self, layers, f):
        return [(n, w, f(j)) for n, w, j in layers]

    # --- đứng, ngồi, cảm xúc ---
    def sitting(self, u, breath=1.0, tail=1.0, tilt=0.0):
        b = sin(u * TAU)
        j = self.p["sit"]
        j = move(j, "ch nk", 0, -0.9 * b * breath)
        j = self.head(j, tilt + 0.9 * sin(u * TAU - 0.9), 0, -1.3 * sin(u * TAU - 0.5) * breath)
        return self.tail(j, 3.5 * tail * sin(u * TAU - 0.6), 11 * tail * sin(u * TAU - 1.7))

    def idle(self, u):
        j = self.sitting(u)
        flick = np.exp(-((u - 0.62) / 0.035) ** 2) + 0.6 * np.exp(-((u - 0.70) / 0.03) ** 2)
        return [("sit", 1, self.ears(j, -13 * flick, False))]

    def sit(self, u):
        return [("sit", 1, self.sitting(u, 1.1, 0.8, 5))]

    def rest(self, u):
        b = 0.5 - 0.5 * cos(u * TAU)
        j = move(self.p["sleep"], "hp ch", 0, -1.8 * b)
        j = move(j, HEAD, 0, -0.7 * sin(u * TAU - 0.8))
        return [("sleep", 1, turn(j, "el", "hd", 5 * np.exp(-((u - 0.5) / 0.06) ** 2)))]

    def look(self, u):
        k = ramp(u, 0, 0.18) - ramp(u, 0.82, 1)
        side = ramp(u, 0.1, 0.3) - 2 * ramp(u, 0.42, 0.6) + ramp(u, 0.8, 1)
        j = self.sitting(u, 1, 1.2)
        j = self.head(j, -9 * side, 2.2 * side, -2.5 * k)
        return [("sit", 1, self.ears(j, 6 * side))]

    def wonder(self, u):
        k = ramp(u, 0, 0.2) - ramp(u, 0.8, 1)
        j = move(self.sitting(u, 1, 1.4), "ch nk", 0, -2 * k)
        j = self.head(j, -15 * k, -1 * k, -4 * k)
        return [("sit", 1, self.ears(self.tail(j, 10 * k, 14 * k), 5 * k))]

    def joy(self, u):
        hop = abs(sin(u * TAU)) * (1 - 0.35 * u)
        squash = 1 + 0.05 * hop - 0.05 * (1 - hop) * (1 if 0.03 < u < 0.97 else 0)
        j = self.tail(self.p["sit"], 8 * sin(u * TAU * 3), 22 * sin(u * TAU * 3 - 0.8))
        j = self.head(j, -7 * hop, 0, -2 * hop)
        j = scale(j, 2 - squash, squash)
        j = {k: v + np.array([0, -13 * hop]) for k, v in j.items()}
        return [("sit", 1, move(self.ears(j, -8 * (1 - hop)), "f2 g2", 1.5 * hop, 2 * hop))]

    def fear(self, u):
        shake = sin(u * TAU * 4)
        j = scale(self.p["sit"], 1.03, 0.9)
        j = self.head(j, 7, -2 + 0.5 * shake, 3)
        j = turn(turn(j, "el", "hd", -20), "er", "hd", 16)
        return [("sit", 1, move(self.tail(j, 14, 26 + 2 * shake), "ch nk", 0.4 * shake, 0))]

    # --- chạy nhảy ---
    def run(self, u):
        """Phi nước đại: duỗi → chụm → duỗi; chân đi về dưới đất, chân đưa tới thì nhấc lên."""
        A, T = self.p["reach"], self.p["tuck"]
        c = 0.5 - 0.5 * cos(u * TAU)
        out = blend(A, T, c)
        lag = lambda d: 0.5 - 0.5 * cos((u - d) * TAU)
        for names, d in (("f1 f2", 0.0), ("g1 g2", -0.07), ("b1 b2", 0.0), ("c1 c2", 0.07)):
            for n in names.split():
                out[n] = A[n] * (1 - lag(d)) + T[n] * lag(d)
        fore, rear = max(0, -sin(u * TAU)), max(0, sin(u * TAU))
        out = move(out, "f2 g2", 0, -7 * fore)
        out = move(out, "f1 g1", 1, -3 * fore)
        out = move(out, "b2 c2", 0, -6 * rear)
        out = move(out, "b1 c1", 0, -2 * rear)
        lift = -3.5 * cos(u * TAU)
        out = {k: v + np.array([0, -max(0, lift + 1) * 0.9 - 1.2 * c]) if k not in FEET.split() else v + np.array([0, -max(0, -lift - 1) * 1.2]) for k, v in out.items()}
        out = turn(out, "nk hd no el er ch", "hp", 3 * sin(u * TAU))
        out = self.head(out, -3 * sin(u * TAU - 0.5))
        out = self.ears(out, -5 - 5 * cos(u * TAU - 0.7))
        out["tt"], out["tm"], out["tb"] = A["tt"], A["tm"], out["hp"] + (A["tb"] - A["hp"])
        out = self.tail(out, 7 * sin(u * TAU - 0.6), 17 * sin(u * TAU - 1.9))
        k = ramp(c, 0.5, 0.74)
        tight = dict(out)
        for n in LEGS.split():
            near = T[n] + (out["ch"] - T["ch"] if n[0] in "fg" else out["hp"] - T["hp"])
            tight[n] = near + (out[n] - near) * 0.45
        return [("reach", 1 - k, out), ("tuck", k, tight)]

    def jump(self, u):
        L = self.between("rise", "apex", u, 0.62)
        return self.each(L, lambda j: self.tail(turn(j, "*", "ch", -9 * (1 - u)), -8 + 10 * u, -14 + 18 * u))

    def fall(self, u):
        L = self.between("apex", "drop", min(1, u * 1.25), 0.45)
        def f(j):
            j = turn(j, "*", "ch", 9 * u)
            return self.ears(self.tail(j, 12 * u, 16 * u), -9 * u)
        return self.each(L, f)

    def land(self, u):
        dip = sin(min(1, u * 1.6) * pi)
        L = self.between("crouch", "sit", ramp(u, 0.25, 1), 0.45)
        def f(j):
            j = self.head(j, 5 * dip, 0, 3 * dip)
            return self.tail(scale(j, 1 + 0.08 * dip, 1 - 0.15 * dip), -10 * dip, -18 * dip)
        return self.each(L, f)

    def brake(self, u):
        L = self.between("stretch", "sit", ramp(u, 0.3, 1), 0.45)
        back = 1 - ramp(u, 0.35, 1)
        def f(j):
            j = turn(j, "*", (8, 0), -13 * back * ramp(u, 0, 0.25))
            j = self.head(j, 10 * back)
            return self.tail(j, 14 * back, 22 * back)
        return self.each(L, f)

    def turn(self, u):
        j = scale(self.p["crouch"], 0.45 + 0.55 * ease(u), 1 + 0.05 * sin(u * pi))
        return [("crouch", 1, self.tail(j, -16 * (1 - u), -28 * (1 - u)))]

    def spin(self, u):
        j = self.tail(self.p["drop"], 14, 22)
        j = self.head(j, 16, -3, 3)
        c = (j["hp"] + j["ch"]) / 2
        return [("drop", 1, turn(j, "*", c, 360 * ease(u)))]

    def dash(self, u):
        order = ["mist", "ghost", "flow"]
        x = u * 2
        i = min(1, int(x))
        k = ramp(x - i, 0.2, 0.8)
        out = []
        for n, w in ((order[i], 1 - k), (order[i + 1], k)):
            j = scale(self.p[n], 1 + 0.14 * sin(u * pi), 1 - 0.08 * sin(u * pi), (40, -36))
            out.append((n, w, j))
        return out

    def vine(self, u):
        s = sin(u * TAU)
        j = turn(self.p["rise"], "*", "ch", -34)
        j = move(j, "f1 f2 g1 g2", 6, -14)
        j = turn(j, "b1 b2 c1 c2", "hp", 14 + 10 * s)
        return [("rise", 1, self.head(self.tail(j, 12 * s, 24 * sin(u * TAU - 1)), 16 + 2 * s))]

    def surf(self, u):
        s, c = sin(u * TAU), cos(u * TAU)
        j = move(self.p["crouch"], "f2 g2", 3, 0)
        j = move(j, "b2 c2", -3, 0)
        body = " ".join(k for k in j if k not in FEET.split())
        j = turn(move(j, body, 0, 5 + 0.8 * c), body, "hp", 2.5 * s)
        j = self.head(j, -3 * s)
        return [("crouch", 1, turn(self.tail(j, 6 * c, 16 * sin(u * TAU - 1)), "*", (0, 0), 1.6 * s))]

    # --- kiếm và đỡ ---
    def blade(self, j, deg, reach=0.0, dy=0.0):
        """Vung kiếm quanh vai: tay và lưỡi kiếm xoay cùng nhau."""
        j = turn(j, "f1 f2 g1 g2 sh sw", "ch", deg * 0.55)
        j = turn(j, "sw", "sh", deg * 0.45)
        return move(j, "f2 g2 sh sw", reach, dy)

    def lunge(self, j, k):
        """Dồn người về trước, chân sau đạp."""
        body = " ".join(n for n in j if n not in "b2 c2".split())
        j = move(j, body, 5 * k, 1.5 * k)
        j = turn(j, "ch nk hd no el er f1 f2 g1 g2 sh sw sc sd", "hp", 7 * k)
        return move(j, "c1 c2", 4 * k, 0)

    def attack_1(self, u):
        wind, hit, back = ramp(u, 0, 0.16), ramp(u, 0.14, 0.36), ramp(u, 0.68, 1)
        L = self.between("ready", "cut", hit * (1 - 0.0 * back), 0.45, 0.2)
        def f(j):
            j = self.blade(j, -34 * wind * (1 - hit) + 14 * hit * (1 - back))
            j = self.lunge(j, -0.7 * wind * (1 - hit) + 1.1 * hit * (1 - back))
            j = turn(j, "sc sd", "nk", 14 * hit * (1 - back))
            return self.tail(j, -8 * hit * (1 - back) + 6 * wind * (1 - hit), -13 * hit * (1 - back))
        return self.each(L, f)

    def attack_2(self, u):
        wind, hit, back = ramp(u, 0, 0.14), ramp(u, 0.12, 0.34), ramp(u, 0.68, 1)
        L = self.between("cut", "ready", hit, 0.4, 0.2)
        def f(j):
            j = self.blade(j, 18 * wind * (1 - hit) - 40 * hit * (1 - back))
            j = self.lunge(j, 0.4 + 0.5 * hit * (1 - back) - 0.4 * back)
            j = self.head(j, -5 * hit * (1 - back))
            return self.tail(j, 12 * hit * (1 - back), 22 * hit * (1 - back))
        return self.each(L, f)

    def attack_3(self, u):
        if u < 0.26:  # thu kiếm ra sau, hạ người
            w = ramp(u, 0, 0.2)
            j = self.blade(self.p["cut"], 36 * w, -6 * w)
            return [("cut", 1, self.tail(self.lunge(j, -1.1 * w), 12 * w, 20 * w))]
        if u < 0.62:  # quét một vòng
            k = (u - 0.26) / 0.36
            j = self.lunge(self.p["sweep"], 0.4 + 1.2 * sin(k * pi / 2))
            j = scale(self.tail(j, -9 * k, -14 * k), 1.04, 1 - 0.05 * sin(k * pi))
            enter = ramp(k, 0, 0.3)
            first = self.lunge(self.blade(self.p["cut"], 36 - 70 * enter), 0.4)
            return [("cut", 1 - enter, first), ("sweep", enter, j)]
        k = ramp(u, 0.62, 0.78)
        rest = ramp(u, 0.8, 1)
        L = self.between("sweep", "cut", k, 0.35, 0.25)
        return self.each(L, lambda j: self.tail(self.lunge(j, 1.6 * (1 - rest)), -9 * (1 - rest), -14 * (1 - rest)))

    def guard(self, u):
        k = ramp(u, 0, 0.8)
        j = self.blade(self.p["ready"], -30 * k, -5 * k, -3 * k)
        j = self.lunge(j, -0.9 * k)
        return [("ready", 1, self.ears(self.head(self.tail(j, 9 * k, 14 * k), 5 * k, -1 * k, 2 * k), -9 * k))]

    def cast(self, u):
        a, b = ramp(u, 0.08, 0.36), ramp(u, 0.74, 1)
        k = a - b
        L = self.between("ready", "bare", k, 0.5, 0.2)
        push = np.exp(-((u - 0.42) / 0.1) ** 2)
        return self.each(L, lambda j: self.head(self.tail(self.lunge(j, 0.9 * k + 0.5 * push), 8 * k, 14 * k), -4 * k))

    # --- đau, gục ---
    def hurt(self, u):
        k = 1 - ramp(u, 0.25, 1)
        j = turn(self.p["drop"], "*", "hp", -20 * k)
        j = self.head(j, 15 * k, -3 * k, 2 * k)
        j = turn(j, LEGS, "hp", -12 * k)
        j = move(j, " ".join(j), -4 * k, 4 - 5 * k)
        return [("drop", 1, self.ears(self.tail(j, -10 * k, -18 * k), -14 * k))]

    def death(self, u):
        if u < 0.42:
            k = ramp(u, 0, 0.42)
            j = self.head(self.p["sit"], 20 * k, 2 * k, 7 * k)
            j = scale(self.tail(j, -10 * k, -26 * k), 1 + 0.06 * k, 1 - 0.2 * k)
            return [("sit", 1, self.ears(j, 10 * k))]
        k = ramp(u, 0.42, 0.62)
        s = ramp(u, 0.45, 0.85)
        j = self.head(self.p["sit"], 20 + 10 * k, 2 + 4 * k, 7 + 10 * k)
        j = scale(self.tail(j, -10, -26), 1.06 + 0.08 * k, 0.8 - 0.2 * k)
        z = scale(self.p["sleep"], 1 - 0.06 * (1 - s), 1.12 - 0.12 * s)
        return [("sit", 1 - k, j), ("sleep", k, z)]


CLIPS = {
    "idle": (32, True, 3.2), "run": (16, True, 0.46), "jump": (8, False, 0.4), "fall": (8, False, 0.35),
    "attack_1": (11, False, 0.38), "attack_2": (11, False, 0.37), "attack_3": (17, False, 0.6),
    "guard": (5, False, 0.12), "cast": (16, False, 0.57), "rest": (16, True, 3.2), "dash": (6, False, 0.2),
    "hurt": (9, False, 0.3), "death": (24, False, 1.2), "turn": (5, False, 0.12), "brake": (8, False, 0.26),
    "land": (8, False, 0.24), "spin": (12, False, 0.36), "vine": (8, True, 0.5), "surf": (12, True, 1),
    "sit": (16, True, 3.2), "look": (22, False, 2.6), "wonder": (20, False, 1.8), "joy": (16, False, 1.1),
    "fear": (12, True, 0.6),
}
