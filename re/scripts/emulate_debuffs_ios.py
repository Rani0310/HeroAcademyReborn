#!/usr/bin/env python3
"""
Run the iOS build's own slot check (0x114bc8, the Steam FUN_0044b8d0) in the
Unicorn CPU emulator: may a hit's debuff go on a unit that already wears
one? See re/README.md "When a hit's debuff goes on".

Only the slot check is run, not the attach or the equip check after it (for
those, emulate_debuffs_steam.py). The unit, what it wears and the debuff's
flags are built by hand. The combo debuff is the control: it's known to go
on once per caster.

Needs Payload/itactics.app/itactics (not in the repo) and Unicorn:
    python3 -m venv /tmp/emu && /tmp/emu/bin/pip install unicorn
    /tmp/emu/bin/python re/scripts/emulate_debuffs_ios.py
"""
import struct
from pathlib import Path

from unicorn import UC_ARCH_ARM, UC_HOOK_CODE, UC_MODE_THUMB, Uc
from unicorn.arm_const import (
    UC_ARM_REG_LR,
    UC_ARM_REG_PC,
    UC_ARM_REG_R0,
    UC_ARM_REG_R1,
    UC_ARM_REG_R2,
    UC_ARM_REG_SP,
)

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / "Payload" / "itactics.app" / "itactics"
IMAGE_BASE = 0x4000
HEAP = 0x10000000
SLOT_CHECK = 0x114BC8

BUFF, EQUIPPED = 2, 7
MULTI_EQUIP = 4  # type flags at +0xac; ReplaceEquip is 2
DEBUFF, OTHER = 1, 2  # type ids: the one going on, and some other
COUNT, ITEM, DONE = HEAP + 0x100, HEAP + 0x110, HEAP + 0x200


def slot_check(flags, one_per_caster_per_unit, worn, caster):
    """Whether `caster` may put DEBUFF on a unit wearing `worn`, a list of
    (type id, who put it there)."""
    cpu = Uc(UC_ARCH_ARM, UC_MODE_THUMB)
    cpu.mem_map(IMAGE_BASE, 0x900000)
    cpu.mem_write(IMAGE_BASE, APP.read_bytes())
    cpu.mem_map(HEAP, 0x100000)

    def write(address, value):
        cpu.mem_write(address, struct.pack("<I", value))

    info, buff_info, unit, listing, vtable, unit_info = (
        HEAP + 0x1000 * k for k in range(1, 7)
    )
    write(info + 0x8, BUFF)
    cpu.mem_write(info + 0xAC, bytes([flags]))
    write(info + 0xDC, buff_info)
    cpu.mem_write(buff_info + 0x1D, bytes([one_per_caster_per_unit]))
    write(unit + 0x50, listing)
    write(listing, vtable)
    write(vtable + 0x4C, COUNT | 1)
    write(vtable + 0x50, ITEM | 1)
    items = []
    for k, (type_id, source) in enumerate(worn):
        item = HEAP + 0x8000 + 0x100 * k
        write(item + 0x28, type_id)
        write(item + 0x30, EQUIPPED)
        write(item + 0x58, source)
        items.append(item)

    # Stand-ins for the calls that need more of the game than this.
    stand_ins = {
        COUNT: lambda: len(items),
        ITEM: lambda: items[cpu.reg_read(UC_ARM_REG_R1)],
        0xB2204: lambda: info,  # type lookup
        0xFFF8C: lambda: unit_info,  # an entity's type
        0x44B54: lambda: 1,  # the same EquipCategory: only gear minds
    }

    def hook(_cpu, address, _size, _data):
        if address in stand_ins:
            cpu.reg_write(UC_ARM_REG_R0, stand_ins[address]())
            cpu.reg_write(UC_ARM_REG_PC, cpu.reg_read(UC_ARM_REG_LR))

    cpu.mem_write(COUNT, b"\x70\x47" * 32)  # bx lr
    cpu.hook_add(UC_HOOK_CODE, hook)
    for register, value in (
        (UC_ARM_REG_SP, HEAP + 0xF0000),
        (UC_ARM_REG_LR, DONE | 1),
        (UC_ARM_REG_R0, unit),
        (UC_ARM_REG_R1, DEBUFF),
        (UC_ARM_REG_R2, caster),
    ):
        cpu.reg_write(register, value)
    cpu.emu_start(SLOT_CHECK | 1, DONE, count=100_000)
    assert cpu.reg_read(UC_ARM_REG_PC) == DONE
    return bool(cpu.reg_read(UC_ARM_REG_R0) & 1)


if __name__ == "__main__":
    combo = (MULTI_EQUIP, True)
    monk = (0, False)
    for title, debuff, worn, caster in (
        ("CONTROL: combo, worn from another caster", combo, [(DEBUFF, 50)], 51),
        ("CONTROL: combo, worn from the same caster", combo, [(DEBUFF, 50)], 50),
        ("Monk's, nothing worn", monk, [], 51),
        ("Monk's, some other debuff worn", monk, [(OTHER, 50)], 51),
        ("Monk's, worn from another Monk", monk, [(DEBUFF, 50)], 51),
        ("Monk's, worn from the same Monk", monk, [(DEBUFF, 50)], 50),
    ):
        answer = "passes" if slot_check(*debuff, worn, caster) else "REFUSES"
        print(f"{title:44}{answer}")
