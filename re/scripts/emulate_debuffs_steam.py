#!/usr/bin/env python3
"""
Run the Steam build's own code for putting an attack's debuffs on its
target, in the Unicorn CPU emulator, and print who ends up wearing what.
See re/README.md "When a hit's debuff goes on".

It starts at 0x446f65 in the attack resolver FUN_004460d0 (the AttachProto
loop, after the damage) and stops at 0x446fd0.

The game's own code: the loop, the slot check FUN_0044b8d0, the attach
FUN_0044cc70's order of steps, and the equip check FUN_0044b7d0.
Stand-ins, in Game._hook: creating the debuff (FUN_00456b70), the max HP
getter (FUN_0044dbf0), taking a caster's old one off (the board's vfunc
+0xdc, FUN_00478a10), and adding it to the unit's list (the rest of
FUN_0044bef0). Damage and HP aren't run: a knockout is set by hand.

The units and debuffs are built by hand too, with the flags database.xml
gives them. The combo debuff is the control: it's known to go on once per
caster and to add up across casters.

Needs re/HeroAcademy.unpacked.exe (not in the repo) and Unicorn:
    python3 -m venv /tmp/emu && /tmp/emu/bin/pip install unicorn
    /tmp/emu/bin/python re/scripts/emulate_debuffs_steam.py
"""
import struct
from pathlib import Path

from unicorn import UC_ARCH_X86, UC_HOOK_CODE, UC_MODE_32, Uc
from unicorn.x86_const import (
    UC_X86_REG_EAX,
    UC_X86_REG_EBP,
    UC_X86_REG_EBX,
    UC_X86_REG_EDI,
    UC_X86_REG_EIP,
    UC_X86_REG_ESI,
    UC_X86_REG_ESP,
)

EXE = Path(__file__).resolve().parents[1] / "HeroAcademy.unpacked.exe"
IMAGE_BASE = 0x400000
HEAP = 0x10000000
STACK = 0x10380000

LOOP_START, LOOP_END = 0x446F65, 0x446FD0

# Entity states (+0x30) and type kinds (+0x8).
STANDING, EQUIPPED, KNOCKED_OUT = 2, 7, 9
UNIT, BUFF = 0, 2
# Type flags at +0x19c.
OVERRIDE_EQUIPPABLE, REPLACE_EQUIP, MULTI_EQUIP = 1, 2, 4


class Game:
    """The exe's code and data, with a small hand-built board around it."""

    def __init__(self):
        self.cpu = Uc(UC_ARCH_X86, UC_MODE_32)
        self.cpu.mem_map(0, 0x1000)  # fs:[0], the exception chain
        self.cpu.mem_map(IMAGE_BASE, 0x500000)
        self.cpu.mem_map(HEAP, 0x400000)
        self._load_exe()
        self._next = HEAP
        self.types = []  # (name, address)
        self.entities = []  # (label, address)
        self.log = []

        # The type registry: an empty remap tree, so a type id indexes the
        # vector straight.
        root = self._alloc(0x40)
        self.write(0x59F370, root)
        for offset in (0, 4, 8):
            self.write(root + offset, root)
        self.cpu.mem_write(root + 0x15, b"\x01")
        self._type_vector = self._alloc(400)
        self.write(0x59F35C, self._type_vector)

        # A list's count (+0x48) and item (+0x4c) calls, and the board's
        # remove-by-caster (+0xdc), which only returns: _hook does its job.
        code = self._alloc(64)
        self.cpu.mem_write(code, bytes.fromhex("8b4104c3"))
        self.cpu.mem_write(code + 16, bytes.fromhex("8b4424048b448108c20400"))
        self._remove = code + 32
        self.cpu.mem_write(self._remove, bytes.fromhex("c20c00"))
        self._vtable = self._alloc(0x200)
        self.write(self._vtable + 0x48, code)
        self.write(self._vtable + 0x4C, code + 16)
        self.write(self._vtable + 0xDC, self._remove)

        self._entity_vector = self._alloc(4000)
        self._world = self._alloc(0x200)
        board = self._alloc(0x40)
        self.write(board, self._vtable)
        self.write(self._world + 0x9C, board)
        self.write(self._world + 0x40, self._entity_vector)
        self._update_vector_ends()
        self.cpu.hook_add(UC_HOOK_CODE, self._hook)

    def _load_exe(self):
        data = EXE.read_bytes()
        pe = struct.unpack_from("<I", data, 0x3C)[0]
        count = struct.unpack_from("<H", data, pe + 6)[0]
        table = pe + 24 + struct.unpack_from("<H", data, pe + 20)[0]
        for i in range(count):
            name, size, rva, raw_size, raw = struct.unpack_from(
                "<8sIIII", data, table + 40 * i
            )
            if name.rstrip(b"\0") in (b".text", b".rdata", b".data"):
                body = data[raw : raw + min(raw_size, size)]
                self.cpu.mem_write(IMAGE_BASE + rva, body)

    def _alloc(self, size):
        address = self._next
        self._next += (size + 15) & ~15
        return address

    def write(self, address, value):
        self.cpu.mem_write(address, struct.pack("<I", value & 0xFFFFFFFF))

    def read(self, address):
        return struct.unpack("<I", self.cpu.mem_read(address, 4))[0]

    def _update_vector_ends(self):
        self.write(0x59F360, self._type_vector + 4 * len(self.types))
        self.write(self._world + 0x44, self._entity_vector + 4 * len(self.entities))

    def add_type(
        self,
        name,
        kind,
        flags=0,
        equippable=True,
        one_per_caster=False,
        one_per_caster_per_unit=False,
    ):
        info, type_id = self._alloc(0x240), len(self.types)
        self.types.append((name, info))
        self.write(self._type_vector + 4 * type_id, info)
        self.write(info + 0x4, type_id)
        self.write(info + 0x8, kind)
        self.write(info + 0x3C, 15)  # EquipCategory: an empty std::string
        # The constructor's defaults (0x48ea73, 0x48ea87): equippable is
        # bit 1 of +0x199, which <NotEquippable/> clears.
        self.cpu.mem_write(info + 0x198, bytes([0xD0, 3 if equippable else 1]))
        self.cpu.mem_write(info + 0x19C, bytes([0x80 | flags]))
        if kind == BUFF:
            buff_info = self._alloc(0x40)
            self.write(info + 0x1FC, buff_info)
            self.write(buff_info + 0x4, -1)  # no ConsumeType
            self.cpu.mem_write(
                buff_info + 0x20, bytes([one_per_caster, one_per_caster_per_unit])
            )
        self._update_vector_ends()
        return type_id

    def add_entity(self, type_id, player, state, label=""):
        entity, index = self._alloc(0x90), len(self.entities)
        self.entities.append((label, entity))
        self.write(self._entity_vector + 4 * index, entity)
        for offset, value in (
            (0x20, self._world),
            (0x24, index),
            (0x28, type_id),
            (0x2C, player),
            (0x30, state),
            (0x44, 1),
            (0x58, -1),  # who put it there
        ):
            self.write(entity + offset, value)
        worn = self._alloc(0x100)
        self.write(worn, self._vtable)
        self.write(entity + 0x50, worn)
        self._update_vector_ends()
        return index

    def set_state(self, index, state):
        self.write(self.entities[index][1] + 0x30, state)

    def _worn(self, index):
        worn = self.read(self.entities[index][1] + 0x50)
        return [self.read(worn + 8 + 4 * k) for k in range(self.read(worn + 4))]

    def _set_worn(self, index, items):
        worn = self.read(self.entities[index][1] + 0x50)
        self.write(worn + 4, len(items))
        for k, item in enumerate(items):
            self.write(worn + 8 + 4 * k, item)

    def worn(self, index):
        """What a unit wears, as "debuff from caster"."""
        return [
            f"{self.types[self.read(item + 0x28)][0]} from "
            f"{self.entities[self.read(item + 0x58)][0]}"
            for item in self._worn(index)
        ]

    def _return(self, value, argument_bytes):
        """Leaves the function just entered, as its `ret n` would."""
        stack = self.cpu.reg_read(UC_X86_REG_ESP)
        self.cpu.reg_write(UC_X86_REG_EAX, value)
        self.cpu.reg_write(UC_X86_REG_ESP, stack + 4 + argument_bytes)
        self.cpu.reg_write(UC_X86_REG_EIP, self.read(stack))

    def _hook(self, cpu, address, _size, _data):
        stack = cpu.reg_read(UC_X86_REG_ESP)
        if address == 0x446F9B:  # back from the slot check
            passed = cpu.reg_read(UC_X86_REG_EAX) & 0xFF
            self.log.append("slot check " + ("passes" if passed else "REFUSES"))
        elif address == 0x44DBF0:  # the max HP getter
            self._return(1000, 8)
        elif address == 0x456B70:  # create an entity (type, player)
            made = self.add_entity(self.read(stack + 4), self.read(stack + 8), 1)
            self._return(made, 8)
        elif address == self._remove:  # (type, caster, any player)
            self._take_off(self.read(stack + 4), self.read(stack + 8))
        elif address == 0x44BF43:  # in the equip, back from its check
            if cpu.reg_read(UC_X86_REG_EAX) & 0xFF:
                self._put_on(
                    cpu.reg_read(UC_X86_REG_ESI), cpu.reg_read(UC_X86_REG_EBX)
                )
                self.log.append("goes on")
            else:
                self.log.append("equip REFUSED")
            cpu.reg_write(UC_X86_REG_EIP, 0x44C60E)  # the equip's epilogue
        elif address == 0x44CD66:  # equipped: skip the achievements
            cpu.reg_write(UC_X86_REG_EIP, 0x44CEF0)  # the attach's epilogue

    def _take_off(self, type_id, caster):
        for index, (label, _) in enumerate(self.entities):
            items = self._worn(index)
            for item in items:
                if (self.read(item + 0x28), self.read(item + 0x58)) == (
                    type_id,
                    caster,
                ):
                    items.remove(item)
                    self._set_worn(index, items)
                    self.log.append(f"old one taken off {label}")
                    break

    def _put_on(self, unit, item_index):
        self.set_state(item_index, EQUIPPED)
        index = [address for _, address in self.entities].index(unit)
        item = self.entities[item_index][1]
        self._set_worn(index, [*self._worn(index), item])

    def hit(self, attacker, target, debuff):
        """`attacker`'s hit on `target`, once its damage is done."""
        self.log = []
        frame = STACK + 0x8000
        stack = frame - 0x1000
        debuffs = self._alloc(16)
        self.write(debuffs, debuff)
        self.write(0x5A1594, debuffs)
        self.write(0x5A1598, debuffs + 4)
        self.write(frame - 0xB0, self._alloc(0x100))  # AttackInfo
        self.write(frame - 0xBC, self.entities[target][1])
        self.write(frame - 0xD0, 0)  # no action record
        self.cpu.mem_write(frame - 0xA1, b"\x01")  # the unit aimed at
        self.cpu.mem_write(frame - 0xCA, b"\x00")  # not shielded
        for register, value in (
            (UC_X86_REG_EBP, frame),
            (UC_X86_REG_ESP, stack),
            (UC_X86_REG_EAX, debuffs),
            (UC_X86_REG_EBX, 0),
            (UC_X86_REG_EDI, self.entities[attacker][1]),
        ):
            self.cpu.reg_write(register, value)
        self.cpu.emu_start(LOOP_START, LOOP_END, count=200_000)
        assert self.cpu.reg_read(UC_X86_REG_EIP) == LOOP_END
        assert self.cpu.reg_read(UC_X86_REG_ESP) == stack
        return ", ".join(self.log)


def play(title, debuff, steps):
    """Prints each step: (attacker, target) hits, (None, target) knocks out."""
    game = Game()
    unit = game.add_type("unit", UNIT)
    crystal = game.add_type("crystal", UNIT, equippable=False)
    debuffs = {
        "monkDebuff": game.add_type("monkDebuff", BUFF, one_per_caster=True),
        "comboDebuff": game.add_type(
            "comboDebuff",
            BUFF,
            MULTI_EQUIP | OVERRIDE_EQUIPPABLE,
            one_per_caster_per_unit=True,
        ),
        "poisonerDebuff": game.add_type("poisonerDebuff", BUFF, REPLACE_EQUIP),
    }
    units = {}
    for attacker, target in steps:
        if attacker and attacker not in units:
            units[attacker] = game.add_entity(unit, 0, STANDING, attacker)
        if target not in units:
            kind = crystal if target == "crystal" else unit
            units[target] = game.add_entity(kind, 1, STANDING, target)

    print(f"\n{title}")
    for attacker, target in steps:
        if attacker is None:
            game.set_state(units[target], KNOCKED_OUT)
            print(f"   ({target} is knocked out)")
        else:
            log = game.hit(units[attacker], units[target], debuffs[debuff])
            print(f"   {attacker} hits {target}: {log}")
    for target in dict.fromkeys(target for _, target in steps):
        print(f"     => {target} wears {game.worn(units[target])}")


if __name__ == "__main__":
    play(
        "CONTROL: the combo debuff, one per caster, adds up across casters",
        "comboDebuff",
        [("a", "x"), ("b", "x"), ("a", "x"), ("c", "x")],
    )
    play("CONTROL: the combo debuff on a crystal", "comboDebuff", [("a", "crystal")])
    play(
        "Three Monks on one unit (a Shadow-raised Monk is a new one too)",
        "monkDebuff",
        [("monk1", "x"), ("monk2", "x"), ("monk3", "x")],
    )
    play("The same Monk twice", "monkDebuff", [("monk1", "x"), ("monk1", "x")])
    play("A Monk moves on", "monkDebuff", [("monk1", "x"), ("monk1", "y")])
    play(
        "A Monk with one out hits a unit another Monk debuffed",
        "monkDebuff",
        [("monk1", "x"), ("monk2", "y"), ("monk2", "x")],
    )
    play(
        "A Monk knocks out a different unit",
        "monkDebuff",
        [("monk1", "x"), (None, "y"), ("monk1", "y")],
    )
    play(
        "A Monk knocks out the unit wearing his debuff",
        "monkDebuff",
        [("monk1", "x"), (None, "x"), ("monk1", "x")],
    )
    play("A Monk on a crystal", "monkDebuff", [("monk1", "x"), ("monk1", "crystal")])
    play("The Poisoner on a crystal", "poisonerDebuff", [("poisoner", "crystal")])
