// ==== 00436030  FUN_00436030  size=608 ====

void FUN_00436030(int param_1)

{
  int iVar1;
  uint uVar2;
  uint uVar3;
  uint uVar4;
  int iVar5;
  int iVar6;
  uint uVar7;
  int *piVar8;
  int *unaff_FS_OFFSET;
  int *local_44;
  int local_40;
  int local_34;
  undefined4 local_30;
  int local_2c;
  undefined4 local_28;
  uint local_24;
  uint local_1c;
  uint local_18;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_005020e8;
  local_10 = *unaff_FS_OFFSET;
  uVar2 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  iVar6 = *(int *)(param_1 + 0x1c);
  iVar5 = *(int *)(param_1 + 0x14);
  if ((iVar6 < 0) || (*(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2 <= iVar6)) {
    local_28 = 0;
  }
  else {
    local_28 = *(undefined4 *)(*(int *)(iVar5 + 0x40) + iVar6 * 4);
  }
  local_34 = FUN_00457680(uVar2);
  FUN_00479340(&local_44);
  local_8 = 0;
  uVar2 = local_40 - (int)local_44 >> 2;
  if (uVar2 != 0) {
    local_1c = 1;
    uVar4 = local_1c;
    local_24 = uVar2;
    piVar8 = local_44;
    do {
      for (; uVar4 < uVar2; uVar4 = uVar4 + 1) {
        iVar6 = *piVar8;
        iVar5 = *(int *)(param_1 + 0x14);
        if ((iVar6 < 0) || (*(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2 <= iVar6)) {
          iVar6 = 0;
        }
        else {
          iVar6 = *(int *)(*(int *)(iVar5 + 0x40) + iVar6 * 4);
        }
        iVar1 = local_44[uVar4];
        if ((iVar1 < 0) || (*(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2 <= iVar1)) {
          iVar5 = 0;
        }
        else {
          iVar5 = *(int *)(*(int *)(iVar5 + 0x40) + iVar1 * 4);
        }
        if (((iVar6 != 0) && (iVar5 != 0)) &&
           (uVar3 = *(int *)(iVar5 + 0x48) - *(int *)(param_1 + 0x3c), uVar7 = (int)uVar3 >> 0x1f,
           local_2c = (uVar3 ^ uVar7) - uVar7,
           uVar3 = *(int *)(iVar6 + 0x48) - *(int *)(param_1 + 0x3c), uVar7 = (int)uVar3 >> 0x1f,
           (int)((uVar3 ^ uVar7) - uVar7) < local_2c)) {
          iVar6 = *piVar8;
          *piVar8 = local_44[uVar4];
          local_44[uVar4] = iVar6;
        }
      }
      local_1c = local_1c + 1;
      piVar8 = piVar8 + 1;
      local_24 = local_24 - 1;
      uVar4 = local_1c;
    } while (local_24 != 0);
  }
  local_24 = 0;
  local_18 = uVar2;
  if (uVar2 != 0) {
    do {
      iVar6 = local_44[local_24];
      iVar5 = *(int *)(param_1 + 0x14);
      if (((-1 < iVar6) && (iVar6 < *(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2)) &&
         (iVar6 = *(int *)(*(int *)(iVar5 + 0x40) + iVar6 * 4), iVar6 != 0)) {
        local_1c = *(uint *)(iVar6 + 0x4c);
        iVar5 = *(int *)(param_1 + 0x3c);
        local_30 = 1;
        local_2c = 0;
        if (*(int *)(iVar6 + 0x48) < iVar5) {
LAB_0043620d:
          local_30 = 0xffffffff;
        }
        else {
          local_1c = *(uint *)(iVar6 + 0x4c);
          if (iVar5 < *(int *)(iVar6 + 0x48)) {
            local_30 = 1;
          }
          else if (iVar5 == 0) {
            local_30 = 1;
          }
          else if ((iVar5 == *(int *)(local_34 + 0x28) + -1) || (*(int *)(iVar6 + 0x2c) == 0))
          goto LAB_0043620d;
        }
        FUN_00450b20(local_28,iVar6,iVar6,&local_30,0);
        uVar2 = local_18;
        if (-1 < *(int *)(iVar6 + 0x24)) {
          piVar8 = *(int **)(param_1 + 0x50);
          uVar4 = *(int *)(param_1 + 0x54) - (int)piVar8 >> 2;
          uVar3 = 0;
          if (uVar4 != 0) {
            do {
              iVar5 = *piVar8;
              if ((iVar5 != 0) && (*(int *)(iVar5 + 4) == *(int *)(iVar6 + 0x24))) {
                *(undefined4 *)(iVar5 + 0x20) = *(undefined4 *)(iVar6 + 0x48);
                *(undefined4 *)(iVar5 + 0x24) = *(undefined4 *)(iVar6 + 0x4c);
                break;
              }
              uVar3 = uVar3 + 1;
              piVar8 = piVar8 + 1;
            } while (uVar3 < uVar4);
          }
        }
      }
      local_24 = local_24 + 1;
    } while (local_24 < uVar2);
  }
  if (local_44 != (int *)0x0) {
    operator_delete(local_44);
  }
  *unaff_FS_OFFSET = local_10;
  return;
}



// ==== callers of FUN_00436030 ====
  0042c75f	0042bb40	FUN_0042bb40	size=5889
