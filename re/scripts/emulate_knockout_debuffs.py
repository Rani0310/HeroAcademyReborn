#!/usr/bin/env python3
"""
Does a hit that knocks its target out put its debuff on it? Runs both
original builds' own code in the Unicorn CPU emulator, from the hit's damage
to its debuff, for every debuff an attack can carry (the Priestess's and the
Monk's among them). Exits with an error if any answer isn't the expected one.
See re/README.md "A hit that knocks its unit out puts nothing on it".

Nothing here says "this unit is knocked out": the hit's damage goes through
the game's own damage function, which takes the HP off and knocks the unit
out itself, and the game's own debuff step follows.

- Steam: 0x446ef3 to 0x446fd0 in the attack resolver FUN_004460d0, in one
  run: the damage FUN_00448a70, the HP change FUN_004490e0/FUN_00449180, the
  knockout FUN_00448ee0, then the AttachProto loop, the slot check
  FUN_0044b8d0, the attach FUN_0044cc70 and the equip check FUN_0044b7d0.
- iOS: the same functions, in two runs on the same unit: the damage 0x114360
  (0x115b94, 0x112d90, 0x117c1c, 0x1085d8), then the loop 0x110278-0x11034e
  (0x114bc8, 0x114d80, 0x112e14, 0x10b32c).

Stand-ins: the target's Defense/Resist (0), max HP and shield, rounding
down, creating the debuff, taking a caster's old one off, adding it to the
unit's list once the game has said yes, and the calls that tell the rest of
the game (the screen, achievements, C++ exceptions) about it.

Each debuff's flags are read from the Steam database.xml, for both builds:
the iOS copy of that file isn't in the repo.

Two checks on the setup itself: the same hit on a target it leaves standing
puts the debuff on, and so does the knocking-out one once the debuff is
given the <CanRevive> flag, the one thing the game's check asks of an item
for a knocked-out unit.

Needs re/HeroAcademy.unpacked.exe and Payload/itactics.app/itactics (not in
the repo) and Unicorn:
    python3 -m venv /tmp/emu && /tmp/emu/bin/pip install unicorn
    /tmp/emu/bin/python re/scripts/emulate_knockout_debuffs.py
"""
import math
import struct
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from unicorn import UC_ARCH_ARM, UC_HOOK_CODE, UC_MODE_THUMB, Uc
from unicorn.arm_const import (
    UC_ARM_REG_C1_C0_2,
    UC_ARM_REG_FPEXC,
    UC_ARM_REG_LR,
    UC_ARM_REG_PC,
    UC_ARM_REG_R0,
    UC_ARM_REG_R1,
    UC_ARM_REG_R2,
    UC_ARM_REG_SP,
)
from unicorn.x86_const import (
    UC_X86_REG_EAX,
    UC_X86_REG_EBP,
    UC_X86_REG_EBX,
    UC_X86_REG_EDI,
    UC_X86_REG_EIP,
    UC_X86_REG_ESP,
)

sys.dont_write_bytecode = True
from emulate_debuffs_steam import (  # noqa: E402
    BUFF,
    EQUIPPED,
    KNOCKED_OUT,
    STACK,
    STANDING,
    UNIT,
    Game,
)

ROOT = Path(__file__).resolve().parents[2]
DATABASE = ROOT / "HeroAcademySteam" / "data" / "database.xml"
IOS_APP = ROOT / "Payload" / "itactics.app" / "itactics"

MAX_HP = 1000
HIT = 200
STATES = {STANDING: "standing", KNOCKED_OUT: "KNOCKED OUT"}


def read_debuffs():
    """Every debuff an attack carries: its flags, and who carries it."""
    entities = {e.get("name"): e for e in ET.parse(DATABASE).iter("entity")}
    debuffs = {}
    for unit, entity in entities.items():
        for proto in entity.iter("AttachProto"):
            name = proto.text.strip()
            item = entities[name]
            has = lambda tag: item.find(tag) is not None  # noqa: E731
            debuffs.setdefault(
                name,
                {
                    "can_revive": has("CanRevive"),
                    "flags": has("OverrideEquippableFlag")
                    | has("ReplaceEquip") << 1
                    | has("MultiEquip") << 2,
                    "one_per_caster": has("BuffInfo/OnePerCaster"),
                    "one_per_caster_per_unit": has("BuffInfo/OnePerCasterPerUnit"),
                    "units": [],
                },
            )["units"].append(unit)
    return debuffs


class Steam(Game):
    """The Steam build: emulate_debuffs_steam's board, with the damage run."""

    def __init__(self, debuff):
        super().__init__()
        code = self._alloc(64)
        self.cpu.mem_write(code, bytes.fromhex("d9eec20400"))  # fldz; ret 4
        self.cpu.mem_write(code + 16, bytes.fromhex("c20400"))  # ret 4
        self.cpu.mem_write(code + 32, bytes.fromhex("30c0c3"))  # al = 0; ret
        self._floor_result = self._alloc(16)
        self.cpu.mem_write(  # fld dword [result]; ret
            code + 48, b"\xd9\x05" + struct.pack("<I", self._floor_result) + b"\xc3"
        )
        self._no_defense, self._floor = code, code + 48
        # The board's "their caster is down" call (+0xe0), and what a unit
        # asks before telling the screen it changed (+0x18): no.
        self.write(self._vtable + 0xE0, code + 16)
        self.write(self._vtable + 0x18, code + 32)
        # The shield and UberchargeInvincibility types, looked up already:
        # nobody here wears either.
        self.write(0x5A31A4, 3)
        self.write(0x5A31A0, 0x7FFE)
        self.write(0x5A319C, 0x7FFF)
        self.write(0x5A31D8, 2)

        self.unit = self.add_type("unit", UNIT)
        self.debuff = self.add_type(
            "debuff",
            BUFF,
            debuff["flags"],
            one_per_caster=debuff["one_per_caster"],
            one_per_caster_per_unit=debuff["one_per_caster_per_unit"],
        )
        if debuff["can_revive"]:
            self.cpu.mem_write(self.types[self.debuff][1] + 0x198, b"\xd4")

    def add_unit(self, player, hp, label):
        index = self.add_entity(self.unit, player, STANDING, label)
        address = self.entities[index][1]
        self.write(address + 0x38, hp)
        self.write(address + 0x18, self._vtable)
        return index

    def state(self, index):
        address = self.entities[index][1]
        return self.read(address + 0x38), self.read(address + 0x30)

    def _hook(self, cpu, address, size, data):
        stack = cpu.reg_read(UC_X86_REG_ESP)
        if address in (0x44D5D0, 0x44D7C0):  # the target's Defense, Resist
            cpu.reg_write(UC_X86_REG_EIP, self._no_defense)
        elif address == 0x44DD60:  # its shield
            self._return(0, 4)
        elif address == 0x436FF0:  # floor(x)
            value = struct.unpack("<f", cpu.mem_read(stack + 4, 4))[0]
            cpu.mem_write(self._floor_result, struct.pack("<f", math.floor(value)))
            cpu.reg_write(UC_X86_REG_EIP, self._floor)
        elif address == 0x45A760:  # whose turn it is, for the achievements
            self._return(0, 0)
        elif address == 0x4512F0:  # the attack's AttachProtos: just this one
            protos = self._alloc(16)
            self.write(protos, self.debuff)
            self.write(0x5A1594, protos)
            self.write(0x5A1598, protos + 4)
            self._return(0, 8)
        elif address == 0x44BF43 and not self.cpu.reg_read(UC_X86_REG_EAX) & 0xFF:
            self.log.append("equip check REFUSES")
            cpu.reg_write(UC_X86_REG_EIP, 0x44C60E)
        else:
            super()._hook(cpu, address, size, data)

    def strike(self, attacker, target, damage):
        self.log = []
        frame = STACK + 0x8000
        stack = frame - 0x1000
        self.write(frame - 0xB0, self._alloc(0x100))  # AttackInfo
        self.write(frame - 0xBC, self.entities[target][1])
        self.write(frame - 0xD0, 0)  # no action record
        self.write(frame - 0xD8, 0)  # damage so far
        self.cpu.mem_write(frame - 0xA1, b"\x01")  # the unit aimed at
        self.cpu.mem_write(frame - 0xCA, b"\x00")  # not shielded
        # The damage call's last two arguments, pushed already: magic, and
        # no crystal bonus.
        self.write(stack - 4, 0)
        self.write(stack - 8, 1)
        for register, value in (
            (UC_X86_REG_EBP, frame),
            (UC_X86_REG_ESP, stack - 8),
            (UC_X86_REG_EAX, damage),
            (UC_X86_REG_EBX, self.entities[target][1]),
            (UC_X86_REG_EDI, self.entities[attacker][1]),
        ):
            self.cpu.reg_write(register, value)
        # ecx = ebx, at 0x446ef4, comes after the push of eax.
        self.cpu.emu_start(0x446EF3, 0x446FD0, count=200_000)
        assert self.cpu.reg_read(UC_X86_REG_EIP) == 0x446FD0
        assert self.cpu.reg_read(UC_X86_REG_ESP) == stack
        return ", ".join(self.log)


class IOS:
    """The iOS build's code and data, with a small hand-built board."""

    IMAGE_BASE = 0x4000
    HEAP = 0x10000000
    STACK = HEAP + 0xF0000
    DEBUFF, UNIT_TYPE = 1, 2

    def __init__(self, debuff):
        self.cpu = Uc(UC_ARCH_ARM, UC_MODE_THUMB)
        self.cpu.mem_map(self.IMAGE_BASE, 0x900000)
        self.cpu.mem_write(self.IMAGE_BASE, IOS_APP.read_bytes())
        self.cpu.mem_map(self.HEAP, 0x100000)
        # Turns the floating point unit on.
        cp = self.cpu.reg_read(UC_ARM_REG_C1_C0_2)
        self.cpu.reg_write(UC_ARM_REG_C1_C0_2, cp | 0xF << 20)
        self.cpu.reg_write(UC_ARM_REG_FPEXC, 0x40000000)

        self._next = self.HEAP + 0x1000
        self.entities = []  # (label, address)
        self._worn = {}  # unit address: [item address]
        self.log = []

        self._type_info = {}
        for type_id, kind in ((self.DEBUFF, BUFF), (self.UNIT_TYPE, UNIT)):
            info = self._type_info[type_id] = self._alloc(0x200)
            self.write(info + 0x8, kind)
            self.write(info + 0xA8, 0x3D0)  # as Steam's +0x198: equippable
        info = self._type_info[self.DEBUFF]
        if debuff["can_revive"]:
            self.write(info + 0xA8, 0x3D4)
        self.write(info + 0xAC, debuff["flags"])
        buff_info = self._alloc(0x40)
        self.write(info + 0xDC, buff_info)
        self.write(buff_info + 0x4, 0xFFFFFFFF)  # no ConsumeType
        self.cpu.mem_write(
            buff_info + 0x1C,
            bytes([debuff["one_per_caster"], debuff["one_per_caster_per_unit"]]),
        )

        # One table of calls serves every object: each entry is a "return"
        # of its own, which _hook answers at.
        self._calls = self._alloc(0x200)
        self.cpu.mem_write(self._calls, b"\x70\x47" * 0x100)
        self._vtable = self._alloc(0x200)
        for offset in range(0, 0x200, 4):
            self.write(self._vtable + offset, self._calls + offset // 2 | 1)
        self._world = self._alloc(0x1000)
        self.write(self._world, self._vtable)
        board = self._alloc(0x40)
        self.write(board, self._vtable)
        self.write(self._world + 0x84, board)

        self._end = self._alloc(16)
        self._protos = self._alloc(16)
        self.write(self._protos, self.DEBUFF)
        self.cpu.hook_add(UC_HOOK_CODE, self._hook)

    def _alloc(self, size):
        address = self._next
        self._next += (size + 15) & ~15
        return address

    def write(self, address, value):
        self.cpu.mem_write(address, struct.pack("<I", value & 0xFFFFFFFF))

    def read(self, address):
        return struct.unpack("<I", self.cpu.mem_read(address, 4))[0]

    def _add_entity(self, type_id, player, state, label):
        entity, index = self._alloc(0x100), len(self.entities)
        self.entities.append((label, entity))
        worn = self._alloc(16)
        self.write(worn, self._vtable)
        self._worn[worn] = []
        for offset, value in (
            (0x18, self._vtable),
            (0x20, self._world),
            (0x24, index),
            (0x28, type_id),
            (0x2C, player),
            (0x30, state),
            (0x44, 1),
            (0x50, worn),
            (0x58, 0xFFFFFFFF),
            (0x6C, 0xFFFFFFFF),
        ):
            self.write(entity + offset, value)
        return index

    def add_unit(self, player, hp, label):
        index = self._add_entity(self.UNIT_TYPE, player, STANDING, label)
        self.write(self.entities[index][1] + 0x38, hp)
        return index

    def state(self, index):
        address = self.entities[index][1]
        return self.read(address + 0x38), self.read(address + 0x30)

    def worn(self, index):
        items = self._worn[self.read(self.entities[index][1] + 0x50)]
        return [
            f"debuff from {self.entities[self.read(item + 0x58)][0]}" for item in items
        ]

    def _hook(self, cpu, address, _size, _data):
        r0, r1 = cpu.reg_read(UC_ARM_REG_R0), cpu.reg_read(UC_ARM_REG_R1)
        answer = None
        if self._calls <= address < self._calls + 0x100:
            offset = (address - self._calls) * 2
            if offset == 0x4C:  # a list's count
                answer = len(self._worn[r0])
            elif offset == 0x50:  # a list's item
                answer = self._worn[r0][r1]
            elif offset == 0xE0:  # the board: take the caster's old one off
                self._take_off(cpu.reg_read(UC_ARM_REG_R2))
                answer = 1
            else:  # telling the rest of the game
                answer = 0
        elif address == 0xFFF8C:  # an entity's type
            answer = self._type_info[self.read(r0 + 0x28)]
        elif address == 0xB2204:  # a type by id
            answer = self._type_info[r1]
        elif address == 0x3C194:  # an entity by index
            answer = self.entities[r1][1]
        elif address == 0x3C04C:  # create an entity (type, player)
            answer = self._add_entity(r1, cpu.reg_read(UC_ARM_REG_R2), 1, "")
        elif address == 0x10202C:  # max HP
            answer = MAX_HP
        elif address in (0x107A70, 0x107C18, 0x117764):  # Defense, Resist, shield
            answer = 0
        elif address == 0x40A88:  # whose turn it is, for the achievements
            answer = 0
        elif address == 0x137EC8:  # to the nearest 5
            value = struct.unpack("<f", struct.pack("<I", r0))[0]
            answer = math.floor(value / 5 + 0.5) * 5
        elif address == 0x43DFC:  # an AttachProto by position: just this one
            answer = self._protos
        elif address == 0x44B54:  # the same EquipCategory: only gear minds
            answer = 1
        elif address >= 0x66D000 and address < 0x66F000:  # system libraries
            # 0: "that's set up already", to the one asking to set up the
            # shield types, so nobody wears them.
            answer = 0
        elif address == 0x1102FA:
            self.log.append("slot check " + ("passes" if r0 & 1 else "REFUSES"))
        elif address == 0x112E84:
            self.log.append("equip check REFUSES")
        elif address == 0x112E96:
            self._put_on()
            self.log.append("goes on")
            cpu.reg_write(UC_ARM_REG_PC, 0x1138B2 | 1)  # the equip's "yes"
        elif address == 0x114F4A:  # equipped or not: skip the achievements
            cpu.emu_stop()
        if answer is not None:
            cpu.reg_write(UC_ARM_REG_R0, answer & 0xFFFFFFFF)
            cpu.reg_write(UC_ARM_REG_PC, cpu.reg_read(UC_ARM_REG_LR))

    def _take_off(self, caster):
        for label, entity in self.entities:
            items = self._worn[self.read(entity + 0x50)]
            for item in items:
                if self.read(item + 0x58) == caster:
                    items.remove(item)
                    self.log.append(f"old one taken off {label}")
                    break

    def _put_on(self):
        item = self.entities[-1][1]
        self.write(item + 0x30, EQUIPPED)
        self._worn[self.read(self._target + 0x50)].append(item)

    def _run(self, start, stop, registers):
        for register, value in registers:
            self.cpu.reg_write(register, value)
        self.cpu.emu_start(start | 1, stop, count=200_000)
        return self.cpu.reg_read(UC_ARM_REG_PC)

    def strike(self, attacker, target, damage):
        self.log = []
        self._target = self.entities[target][1]
        # The damage: (unit, how much, magic, no crystal bonus).
        self.cpu.reg_write(UC_ARM_REG_R0 + 3, 0)
        end = self._run(
            0x114360,
            self._end,
            (
                (UC_ARM_REG_SP, self.STACK),
                (UC_ARM_REG_LR, self._end | 1),
                (UC_ARM_REG_R0, self._target),
                (UC_ARM_REG_R1, damage),
                (UC_ARM_REG_R2, 1),
            ),
        )
        assert end == self._end
        # Then the loop, once round, in the resolver's own stack frame.
        frame = self.STACK - 0x2000
        for offset, value in (
            (0x680, 0),  # which AttachProto
            (0x774, 1),  # the unit aimed at
            (0x6F8, 0),  # not shielded
            (0x778, self._target),
            (0x5BC, self.entities[attacker][1]),
            (0x818, self._alloc(0x100)),  # AttackInfo
            (0x81C, 0),  # no action record
        ):
            self.write(frame + offset, value)
        end = self._run(0x110278, 0x11034E, ((UC_ARM_REG_SP, frame),))
        assert end & ~1 in (0x11034E, 0x114F4A)
        return ", ".join(self.log)


def play(build, debuff, hp, worn_already=False, elsewhere=False):
    """One hit of HIT on a target with `hp`: what the game's code did, the
    target's HP and state after, what it wears, and what the unit the
    attacker had already hit wears."""
    game = build(debuff)
    attacker = game.add_unit(0, MAX_HP, "attacker")
    target = game.add_unit(1, MAX_HP if worn_already else hp, "target")
    other = game.add_unit(1, MAX_HP, "other")
    if worn_already:
        game.strike(attacker, target, HIT)
        assert game.worn(target)
        game.write(game.entities[target][1] + 0x38, hp)
    if elsewhere:
        game.strike(attacker, other, HIT)
        assert game.worn(other)
    log = game.strike(attacker, target, HIT)
    return log, *game.state(target), game.worn(target), game.worn(other)


def main():
    debuffs = read_debuffs()
    wrong = 0

    def report(title, build, expected, debuff, hp, **setup):
        """`expected`: knocked out?, wears it?, and does "other" still?"""
        nonlocal wrong
        log, hp_after, state, worn, other = play(build, debuff, hp, **setup)
        right = (state == KNOCKED_OUT, bool(worn), bool(other)) == expected
        wrong += not right
        print(
            f"  {build.__name__:6}{title:34}{hp:4} HP -> {hp_after:3}, "
            f"{STATES[state]:12}{'WEARS IT' if worn else 'no debuff':10} "
            f"[{log}]{'' if right else '  <-- NOT AS EXPECTED'}"
        )

    for name, debuff in debuffs.items():
        print(f"\n{name} ({', '.join(debuff['units'])}), a hit of {HIT}:")
        for build in (Steam, IOS):
            report("left standing", build, (False, True, False), debuff, MAX_HP)
            report("knocked out", build, (True, False, False), debuff, HIT)
            report(
                "CONTROL: with CanRevive added",
                build,
                (True, True, False),
                {**debuff, "can_revive": True},
                HIT,
            )

    print("\nWearing it already when knocked out: it stays on the body.")
    for name in ("weakenBuff", "monkDebuff"):
        for build in (Steam, IOS):
            expected = (True, True, False)
            report(name, build, expected, debuffs[name], HIT, worn_already=True)

    print("\nOn another unit when the attacker knocks this one out:")
    print("the Priestess's stays there, the Monk's comes off it.")
    for name, stays in (("weakenBuff", True), ("monkDebuff", False)):
        for build in (Steam, IOS):
            expected = (True, False, stays)
            report(name, build, expected, debuffs[name], HIT, elsewhere=True)

    print(f"\n{'All as expected.' if not wrong else f'{wrong} NOT AS EXPECTED.'}")
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
