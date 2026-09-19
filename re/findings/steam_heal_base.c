// ==== 0044d140  the int the heal magnitude is built from ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined4 __thiscall FUN_0044d140(int param_1,int param_2)

{
  char cVar1;
  float fVar2;
  int *piVar3;
  int *piVar4;
  uint uVar5;
  int iVar6;
  int iVar7;
  undefined4 *puVar8;
  undefined4 **ppuVar9;
  int *piVar10;
  undefined4 uVar11;
  uint uVar12;
  undefined4 *puVar13;
  undefined4 unaff_EBX;
  int *unaff_FS_OFFSET;
  undefined4 uStack_3c;
  int local_38;
  float local_34;
  undefined4 *local_30;
  undefined4 *puStack_2c;
  void *pvStack_28;
  int iStack_24;
  undefined4 uStack_20;
  int local_14;
  undefined1 *puStack_10;
  undefined4 uStack_c;
  
  uStack_c = 0xffffffff;
  puStack_10 = &LAB_004f9528;
  local_14 = *unaff_FS_OFFSET;
  uVar5 = DAT_00590580 ^ (uint)&stack0xffffffb8;
  *unaff_FS_OFFSET = (int)&local_14;
  iVar6 = FUN_0043a940(*(undefined4 *)(param_2 + 0x28));
  iVar6 = *(int *)(iVar6 + 0x140);
  if (param_1 != 0) {
    uVar11 = *(undefined4 *)(param_1 + 0x28);
    iVar7 = FUN_0043a940(uVar11);
    if (iVar7 != 0) {
      iVar7 = FUN_0043a940(uVar11);
      uStack_3c = CONCAT13(1,(undefined3)uStack_3c);
      if ((*(byte *)(iVar7 + 0x199) & 4) != 0) goto LAB_0044d1aa;
    }
  }
  uStack_3c = uStack_3c & 0xffffff;
LAB_0044d1aa:
  local_38 = iVar6 + *(int *)(param_2 + 100) * 0x32;
  iVar6 = FUN_00479050(uVar5);
  if ((*(int *)(*(int *)(param_2 + 0x20) + 0x9c) == *(int *)(param_2 + 0x44)) &&
     (*(int *)(iVar6 + 0x20) != 0)) {
    iVar6 = FUN_0043a940(*(undefined4 *)(param_2 + 0x28));
    local_30 = *(undefined4 **)(iVar6 + 0x15c);
    FUN_0048b1e0(0,&local_38,local_30);
  }
  if (*(int *)(param_2 + 0x50) != 0) {
    iVar7 = 0;
    local_34 = 0.0;
    iVar6 = (**(code **)(**(int **)(param_2 + 0x50) + 0x48))();
    if (0 < iVar6) {
      do {
        iVar6 = (**(code **)(**(int **)(param_2 + 0x50) + 0x4c))(iVar7);
        if (iVar6 != 0) {
          fVar2 = *(float *)(iVar6 + 0x28);
          local_34 = fVar2;
          FUN_0043ab00();
          if (local_30 == DAT_0059f370) {
            if (((int)fVar2 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= (int)fVar2))
            goto LAB_0044d306;
            iVar6 = *(int *)(DAT_0059f35c + (int)fVar2 * 4);
          }
          else {
            iVar6 = *(int *)(DAT_0059f35c + local_30[4] * 4);
          }
          if (((iVar6 != 0) && (*(int *)(iVar6 + 8) - 1U < 2)) && (*(int *)(iVar6 + 0x1fc) != 0)) {
            local_34 = (float)(int)uStack_3c;
            FUN_0048ce00(0x3f800000);
            uStack_3c = FUN_004f30a0();
            if ((char)((uint)unaff_EBX >> 0x18) == '\0') {
              local_34 = (float)(int)uStack_3c;
              FUN_0048ce00(0x3f800000);
              uStack_3c = FUN_004f30a0();
            }
          }
        }
LAB_0044d306:
        iVar7 = local_38 + 1;
        local_38 = iVar7;
        iVar6 = (**(code **)(**(int **)(param_2 + 0x50) + 0x48))();
      } while (iVar7 < iVar6);
    }
  }
  FUN_00447b90(param_2,2,&local_38);
  iVar6 = *(int *)(param_2 + 0x28);
  cVar1 = *(char *)((int)DAT_0059f370[1] + 0x15);
  puVar8 = (undefined4 *)DAT_0059f370[1];
  puStack_2c = DAT_0059f370;
  while (puVar13 = puVar8, cVar1 == '\0') {
    if ((int)puVar13[3] < iVar6) {
      puVar8 = (undefined4 *)puVar13[2];
      puVar13 = puStack_2c;
    }
    else {
      puVar8 = (undefined4 *)*puVar13;
    }
    cVar1 = *(char *)((int)puVar8 + 0x15);
    puStack_2c = puVar13;
  }
  if ((puStack_2c == DAT_0059f370) || (iVar6 < (int)puStack_2c[3])) {
    local_30 = DAT_0059f370;
    ppuVar9 = &local_30;
  }
  else {
    ppuVar9 = &puStack_2c;
  }
  if (*ppuVar9 == DAT_0059f370) {
    if ((iVar6 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar6)) {
      iVar6 = 0;
    }
    else {
      iVar6 = *(int *)(DAT_0059f35c + iVar6 * 4);
    }
  }
  else {
    iVar6 = *(int *)(DAT_0059f35c + (*ppuVar9)[4] * 4);
  }
  puVar8 = *(undefined4 **)(iVar6 + 0x204);
  uVar5 = 0;
  local_30 = puVar8;
  iVar6 = FUN_0044dbf0(param_2,0);
  if (iVar6 < 1) {
    local_34 = 0.0;
  }
  else {
    puStack_2c = *(undefined4 **)(param_2 + 0x38);
    local_34 = (float)(int)puStack_2c;
    puStack_2c = (undefined4 *)FUN_0044dbf0(param_2,0);
    local_34 = local_34 / (float)(int)puStack_2c;
  }
  if (local_34 < (float)puVar8[0x1f]) {
    local_38 = FUN_004f30a0();
  }
  pvStack_28 = (void *)0x0;
  iStack_24 = 0;
  uStack_20 = 0;
  uStack_c = 0;
  FUN_00445cd0(param_2,0xffffffff,0);
  local_34 = -NAN;
  uVar12 = iStack_24 - (int)pvStack_28 >> 2;
  if (uVar12 != 0) {
    iVar6 = *(int *)(param_2 + 0x20);
    do {
      iVar7 = *(int *)((int)pvStack_28 + uVar5 * 4);
      if ((((-1 < iVar7) && (iVar7 < *(int *)(iVar6 + 0x44) - *(int *)(iVar6 + 0x40) >> 2)) &&
          (iVar7 = *(int *)(*(int *)(iVar6 + 0x40) + iVar7 * 4), iVar7 != 0)) &&
         (((*(int *)(iVar7 + 0x30) != 10 && (*(int *)(iVar7 + 0x30) != 9)) &&
          (*(int *)(param_2 + 0x2c) != *(int *)(iVar7 + 0x2c))))) {
        local_34 = (float)((int)local_34 + 1);
      }
      uVar5 = uVar5 + 1;
    } while (uVar5 < uVar12);
    puVar8 = local_30;
    if (0 < (int)local_34) {
      local_38 = local_38 + local_30[0x16] * (int)local_34;
    }
  }
  if (0.0 < (float)puVar8[0x20]) {
    iVar6 = FUN_0044dbf0(param_2,0);
    if (iVar6 < 1) {
      local_30 = (undefined4 *)0x0;
    }
    else {
      puStack_2c = *(undefined4 **)(param_2 + 0x38);
      local_30 = (undefined4 *)(float)(int)puStack_2c;
      puStack_2c = (undefined4 *)FUN_0044dbf0(param_2,0);
      local_30 = (undefined4 *)((float)local_30 / (float)(int)puStack_2c);
    }
    local_38 = FUN_004f30a0();
  }
  if (0 < (int)puVar8[0x29]) {
    iVar6 = *(int *)(param_2 + 0x20);
    piVar3 = *(int **)(iVar6 + 0x54);
    iVar7 = 0;
    piVar4 = *(int **)(iVar6 + 0x50);
    for (piVar10 = piVar4; (piVar10 != piVar3 && (*piVar10 != *(int *)(iVar6 + 0x60)));
        piVar10 = piVar10 + 1) {
    }
    if (piVar10 == piVar4) {
      iVar7 = 0;
    }
    else {
      piVar10 = piVar10 + -1;
      if (piVar10 != piVar3) {
        iVar7 = 0;
        do {
          iVar6 = *piVar10;
          if ((iVar6 != 0) &&
             (((*(int *)(iVar6 + 0x20) != 4 || (*(int *)(iVar6 + 0x1c) != *(int *)(param_2 + 0x24)))
              || (iVar7 = iVar7 + 1, piVar10 == piVar4)))) break;
          piVar10 = piVar10 + -1;
        } while (piVar10 != piVar3);
      }
    }
    local_38 = local_38 + puVar8[0x29] * iVar7;
  }
  puStack_2c = (undefined4 *)((float)local_38 / (float)_DAT_0052c258 + (float)_DAT_0052c130);
  FUN_00436ff0(puStack_2c);
  uVar11 = FUN_004f30a0();
  if (pvStack_28 != (void *)0x0) {
    operator_delete(pvStack_28);
  }
  *unaff_FS_OFFSET = local_14;
  return uVar11;
}



// ==== 004f30a0  float->int conversion used on the product ====

ulonglong __fastcall FUN_004f30a0(undefined4 param_1,undefined4 param_2)

{
  ulonglong uVar1;
  uint uVar2;
  float fVar3;
  float10 in_ST0;
  uint local_20;
  float fStack_1c;
  
  if (DAT_005a3434 == 0) {
    uVar1 = (ulonglong)ROUND(in_ST0);
    local_20 = (uint)uVar1;
    fStack_1c = (float)(uVar1 >> 0x20);
    fVar3 = (float)in_ST0;
    if ((local_20 != 0) || (fVar3 = fStack_1c, (uVar1 & 0x7fffffff00000000) != 0)) {
      if ((int)fVar3 < 0) {
        uVar1 = uVar1 + (0x80000000 < (uint)-(float)(in_ST0 - (float10)(longlong)uVar1));
      }
      else {
        uVar2 = (uint)(0x80000000 < (uint)(float)(in_ST0 - (float10)(longlong)uVar1));
        uVar1 = CONCAT44((int)fStack_1c - (uint)(local_20 < uVar2),local_20 - uVar2);
      }
    }
    return uVar1;
  }
  return CONCAT44(param_2,(int)in_ST0);
}



// ==== 0044dbf0  max-value getter ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_0044dbf0(int param_1,char param_2)

{
  undefined4 uVar1;
  int iVar2;
  int iVar3;
  int local_14;
  int local_10;
  int local_8;
  
  iVar2 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_8 = *(int *)(iVar2 + 0x134);
  if (*(int *)(param_1 + 0x50) != 0) {
    local_10 = 0;
    iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    if (0 < iVar2) {
      do {
        iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(local_10);
        if (iVar2 != 0) {
          iVar2 = *(int *)(iVar2 + 0x28);
          FUN_0043ab00();
          if (local_14 == DAT_0059f370) {
            if ((iVar2 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar2)) goto LAB_0044dd07;
            iVar2 = *(int *)(DAT_0059f35c + iVar2 * 4);
          }
          else {
            iVar2 = *(int *)(DAT_0059f35c + *(int *)(local_14 + 0x10) * 4);
          }
          if (((iVar2 != 0) && (*(int *)(iVar2 + 8) - 1U < 2)) && (*(int *)(iVar2 + 0x1fc) != 0)) {
            uVar1 = *(undefined4 *)(param_1 + 0x28);
            FUN_0043a940(uVar1);
            FUN_0048ce00(0x3f800000);
            iVar2 = FUN_004f30a0();
            if ((param_2 == '\0') || (iVar3 = FUN_0043a940(uVar1), *(int *)(iVar3 + 0x134) < iVar2))
            {
              iVar3 = FUN_0043a940(uVar1);
              local_8 = local_8 + (iVar2 - *(int *)(iVar3 + 0x134));
            }
          }
        }
LAB_0044dd07:
        local_10 = local_10 + 1;
        iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
      } while (local_10 < iVar2);
    }
  }
  FUN_00436ff0((float)(*(int *)(param_1 + 0x60) + local_8) / (float)_DAT_0052c258 +
               (float)_DAT_0052c130);
  FUN_004f30a0();
  return;
}



